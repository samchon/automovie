import type {
  IAutoMovieGarmentStretchFit,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanUnderwear,
  IAutoMovieInspectionRequest,
} from "@automovie/interface";
import {
  AutoMovieRenderInspection,
  AutoMovieRenderInspectionRequest,
  type IAutoMovieRenderInspectionHandle,
} from "@automovie/render";
import assert from "node:assert/strict";
import * as THREE from "three";
import { beforeAll, test } from "vitest";

import { bindHumanTube } from "../../../internal/test/skin-rig/bindHumanTube";
import { createHumanCaptureTubeFigure } from "../../../internal/test/skin-rig/createHumanCaptureTubeFigure";
import type { IHumanCaptureActionScene } from "../IHumanCaptureActionScene";
import type { IHumanCaptureFigure } from "../IHumanCaptureFigure";
import type { IHumanCaptureShot } from "../IHumanCaptureShot";
import { listHumanCaptureShots } from "../listHumanCaptureShots";
import { prepareHumanCapturePoses } from "../prepareHumanCapturePoses";
import { buildHumanUnderwearMatrix } from "./buildHumanUnderwearMatrix";

const SET: IAutoMovieHumanUnderwear = { top: "bra", bottom: "boxerBriefs", color: "#145c78" };
const COVERED: IAutoMovieGarmentStretchFit.IReport = {
  success: true,
  regions: ["chest", "pelvis"].map((name) =>
    ({ name, success: true, required: 1, uncovered: 0, unresolved: 0, reason: null })),
};

let skin: IAutoMovieHumanPreparedSkin;
beforeAll((): void => {
  skin = bindHumanTube(false).skin;
});

/** A fitted layer pair on a synthetic tube, with no raster or display. */
function fixture() {
  const figure: IHumanCaptureFigure = createHumanCaptureTubeFigure(skin);
  const { root, scene, camera, instance } = figure;
  const pose = prepareHumanCapturePoses(skin, figure.touch);
  const shots: IHumanCaptureShot[] = listHumanCaptureShots([{
    actions: ["neutral", "seated"].map(pose),
    of: [{ name: "waist", joints: ["hips"], from: ["front"] }],
  }]);
  const top = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide }));
  const bottom = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide }));
  top.name = "underwear.bra";
  bottom.name = "underwear.boxerBriefs";
  const state = {
    coverage: COVERED, count: 0, disposed: 0, stale: false, failed: false, mounted: true,
  };
  function build(choice: IAutoMovieHumanUnderwear = SET): IHumanCaptureActionScene {
    return buildHumanUnderwearMatrix(figure, shots, () => {
      if (!state.mounted) throw new Error("Impossible fit");
      instance.model.object.add(top, bottom);
      return {
        update(): IAutoMovieGarmentStretchFit.IReport {
          assert.equal(root.visible, false);
          ++state.count;
          if (state.failed) throw new Error("Cannot fit this pose");
          top.visible = bottom.visible = true;
          return state.coverage;
        },
        dispose(): void {
          ++state.disposed;
          top.removeFromParent();
          bottom.removeFromParent();
        },
      };
    }, choice, {
      required: true, mannequin: false,
      follow(): void {
        if (state.stale) throw new Error("Stale brow");
      },
    });
  }
  function inspect(patch: Partial<IAutoMovieInspectionRequest>): void {
    const handle: IAutoMovieRenderInspectionHandle = AutoMovieRenderInspection.apply({
      scene,
      request: { ...AutoMovieRenderInspectionRequest.parseRequest(() => undefined), ...patch },
    });
    try {
      // The renderer calls this on the scene, even if no garment enters its draw list.
      scene.onBeforeRender(
        { clippingPlanes: [] } as unknown as THREE.WebGLRenderer,
        scene, camera, top.geometry, top.material, root,
      );
    } finally {
      handle.restore();
    }
  }
  function dispose(matrix?: IHumanCaptureActionScene): void {
    if (matrix) matrix.dispose();
    else figure.dispose();
    for (const mesh of [top, bottom]) {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
  }
  return { build, state, root, top, bottom, figure, inspect, shots, dispose };
}

test("a required outfit never admits a missing layer or an impossible mount", (): void => {
  const f = fixture();
  try {
    assert.throws(() => f.build({ ...SET, bottom: "none" }), /lower garment/u);
    assert.equal(f.root.visible, false);
    f.state.mounted = false;
    assert.throws(() => f.build(), /neutral.*Impossible fit/u);
    assert.equal(f.root.visible, false);
  } finally {
    f.dispose();
  }
});

test("a required outfit checks both regions, failed updates and stale layers before revealing the pose", async (): Promise<void> => {
  const f = fixture();
  const matrix = f.build();
  try {
    assert.equal(f.root.visible, false);
    await matrix.seek(0);
    assert.equal(f.root.visible, true);
    for (const coverage of [
      { ...COVERED, success: false, findings: ["excess stretch"] },
      { ...COVERED, regions: COVERED.regions.slice(0, 1) },
      { ...COVERED, regions: COVERED.regions.map((region) => ({ ...region, unresolved: 1 })) },
    ]) {
      f.state.coverage = coverage;
      await assert.rejects(matrix.seek(1), (error: Error): boolean => {
        assert.match(error.message, /seated.*coverage/u);
        assert.equal((error.cause as Error).cause, coverage);
        return true;
      });
      assert.equal(f.root.visible, false);
    }
    f.state.coverage = COVERED;
    f.state.failed = true;
    await assert.rejects(matrix.seek(1), /seated.*Cannot fit this pose/u);
    assert.equal(f.root.visible, false);
    f.state.failed = false;
    f.state.stale = true;
    await assert.rejects(matrix.seek(1), /seated.*Stale brow/u);
    assert.equal(f.root.visible, false);
    f.state.stale = false;
    await matrix.seek(1);
    assert.equal(f.root.visible, true);
    const initial: IHumanCaptureShot = f.shots[0]!;
    f.shots[0] = {
      ...initial,
      action: { name: "invalid", pose: { root: null, values: [{ coordinate: { of: "absent" }, value: 1 }] } },
    };
    await assert.rejects(matrix.seek(0), /invalid.*absent.*name/u);
    assert.equal(f.root.visible, false);
    f.shots[0] = { ...initial, region: { name: "invalid", joints: ["missing"], from: ["front"] } };
    await assert.rejects(matrix.seek(0), /neutral.*missing joint/u);
    assert.equal(f.root.visible, false);
  } finally {
    f.dispose(matrix);
  }
  matrix.dispose();
  assert.equal(f.state.disposed, 1);
});

test("a required outfit checks each inspection after masks, passes and sections without another fit", async (): Promise<void> => {
  const f = fixture();
  const matrix = f.build();
  try {
    for (const shade of ["beauty", "depth", "normal", "mask"] as const) {
      await matrix.seek(0);
      f.inspect({ shade });
      assert.equal(f.root.visible, true);
      assert.throws(() => f.inspect({ shade, hide: ["**/underwear.bra"] }), /underwear.bra/u);
      assert.equal(f.root.visible, false);
    }
    await matrix.seek(0);
    assert.throws(() => f.inspect({ parts: ["**/underwear.bra"] }), /underwear.boxerBriefs/u);
    assert.equal(f.root.visible, false);
    await matrix.seek(0);
    assert.throws(() => f.inspect({
      section: { point: { x: 0, y: 0, z: 0 }, normal: { x: 1, y: 0, z: 0 } },
    }), /uncut surface/u);
    assert.equal(f.root.visible, false);
    await matrix.seek(0);
    f.bottom.visible = false;
    await assert.rejects(matrix.seek(0), /underwear.boxerBriefs/u);
    assert.equal(f.root.visible, false);
    f.bottom.visible = true;
    f.top.material.opacity = 0.5;
    await assert.rejects(matrix.seek(0), /opaque/u);
    assert.equal(f.root.visible, false);
    f.top.material.opacity = 1;
    f.top.removeFromParent();
    await assert.rejects(matrix.seek(0), /underwear.bra/u);
    assert.equal(f.root.visible, false);
    assert.equal(f.state.count, 1);
  } finally {
    f.dispose(matrix);
  }
});

test("a required outfit cannot reveal a superseded or disposed placement", async (): Promise<void> => {
  const f = fixture();
  const matrix = f.build();
  try {
    const first: Promise<void> = matrix.seek(0);
    f.state.failed = true;
    const second: Promise<void> = matrix.seek(1);
    await first;
    await assert.rejects(second, /Cannot fit/u);
    assert.equal(f.root.visible, false);
    f.state.failed = false;
    const last: Promise<void> = matrix.seek(0);
    matrix.dispose();
    await last;
    assert.equal(f.root.visible, false);
    assert.equal(f.state.disposed, 1);
  } finally {
    f.dispose(matrix);
  }
});

test("a required outfit names missing measurements and retains the invalid report", async (): Promise<void> => {
  const f = fixture();
  const matrix = f.build();
  try {
    f.state.coverage = { ...COVERED, regions: COVERED.regions.slice(0, 1) };
    await assert.rejects(matrix.seek(0), /coverage.*pelvis/u);
    assert.equal(f.root.visible, false);
    f.state.coverage = { ...COVERED, success: false };
    await assert.rejects(matrix.seek(0), /coverage.*failed/u);
    assert.equal(f.root.visible, false);
  } finally {
    f.dispose(matrix);
  }
});

test("a required outfit checks original visibility under a scene override", async (): Promise<void> => {
  const f = fixture();
  const matrix = f.build();
  const override = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  try {
    await matrix.seek(0);
    f.figure.scene.overrideMaterial = override;
    f.inspect({});
    f.top.material.visible = false;
    assert.throws(() => f.inspect({}), /underwear.bra/u);
    assert.equal(f.root.visible, false);
  } finally {
    f.figure.scene.overrideMaterial = null;
    override.dispose();
    f.dispose(matrix);
  }
});

test.each(["position", "index", "draw range"] as const)(
  "a required outfit rejects a changed %s before a repeated draw without refitting",
  async (fault): Promise<void> => {
    const f = fixture();
    const matrix = f.build();
    const { geometry } = f.bottom;
    try {
      await matrix.seek(0);
      f.inspect({});
      assert.ok(f.root.visible);
      const position = geometry.getAttribute("position");
      assert.ok(position instanceof THREE.BufferAttribute);
      const index = geometry.index!;
      const places = position.array;
      const triangles = index.array;
      const count = geometry.drawRange.count;
      // Swapping the array does not advance the attribute's version.
      if (fault === "position") position.array = new Float32Array(places.length);
      else if (fault === "index") index.array = new Uint16Array(triangles.length);
      else geometry.setDrawRange(0, Number.NaN);
      assert.throws(() => f.inspect({}), /underwear\.boxerBriefs/u);
      assert.ok(!f.root.visible);
      position.array = places;
      index.array = triangles;
      geometry.setDrawRange(0, count);
      await matrix.seek(0);
      f.inspect({});
      assert.ok(f.root.visible);
      assert.equal(f.state.count, 1);
    } finally {
      f.dispose(matrix);
    }
  },
);

test("a required outfit checks both camera clips and the current rest shape on each draw", async (): Promise<void> => {
  const f = fixture();
  const matrix = f.build();
  const { camera, instance } = f.figure;
  const { near, far } = camera;
  try {
    for (const limit of ["near", "far"] as const) {
      await matrix.seek(0);
      camera[limit] = camera.position.length();
      camera.updateProjectionMatrix();
      assert.throws(() => f.inspect({}), /clip/u);
      assert.equal(f.root.visible, false);
      camera.near = near;
      camera.far = far;
      camera.updateProjectionMatrix();
    }
    await matrix.seek(0);
    f.inspect({});
    instance.applyShape({ positions: new Map([["body", skin.bodyMesh.positions]]) });
    assert.throws(() => f.inspect({}), /wearer/u);
    assert.equal(f.root.visible, false);
  } finally {
    f.dispose(matrix);
  }
});
