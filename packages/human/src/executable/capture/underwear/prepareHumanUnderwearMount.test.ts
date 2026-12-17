import type { AutoMovieArchetypeUnderwear } from "@automovie/archetypes";
import type { IAutoMovieHumanPreparedSkin } from "@automovie/interface";
import {
  AutoMovieRenderPreparedModel,
  type IAutoMovieRenderModelInstance,
  type IAutoMovieRenderPreparedModel,
} from "@automovie/render";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { prepareHumanGarmentTube } from "../../../internal/test/skin-rig/prepareHumanGarmentTube";
import { prepareHumanSkinTube } from "../../../internal/test/skin-rig/prepareHumanSkinTube";
import { prepareHumanUnderwearMount } from "./prepareHumanUnderwearMount";

function inspect(
  skin: IAutoMovieHumanPreparedSkin,
  check: (update: () => void, top: THREE.Mesh, bottom: THREE.Mesh) => void,
  arrange?: (body: THREE.SkinnedMesh) => void,
): void {
  const template: IAutoMovieRenderPreparedModel = AutoMovieRenderPreparedModel.prepare(skin.model);
  const instance: IAutoMovieRenderModelInstance = template.instantiate(skin.jointAxes, skin.restFrames);
  try {
    const body: THREE.Object3D | undefined = instance.model.parts.get("body");
    assert.ok(body instanceof THREE.SkinnedMesh);
    arrange?.(body);
    const mount: ReturnType<typeof prepareHumanUnderwearMount> =
      prepareHumanUnderwearMount(skin, instance, {
        bottom: "boxerBriefs", top: "bra", color: "#124155",
      });
    try {
      const model: THREE.Object3D = instance.model.object;
      model.updateMatrixWorld(true);
      const top: THREE.Object3D | undefined = model.getObjectByName("underwear.bra");
      const bottom: THREE.Object3D | undefined = model.getObjectByName("underwear.boxerBriefs");
      assert.ok(top instanceof THREE.Mesh && bottom instanceof THREE.Mesh);
      assert.ok(!top.visible && !bottom.visible);
      check(mount.update, top, bottom);
    } finally {
      mount.dispose();
    }
  } finally {
    instance.dispose();
    template.dispose();
  }
}

test("a drawn seam copy must agree with its original even outside both panels", (): void => {
  let shift: number = 0;
  inspect(prepareHumanGarmentTube(), (update: () => void, top: THREE.Mesh, bottom: THREE.Mesh): void => {
    update();
    assert.ok(top.visible && bottom.visible);
    shift = 0.001;
    assert.throws(update, /Divergent garment skin copies/u);
    assert.ok(!top.visible && !bottom.visible);
  }, (body: THREE.SkinnedMesh): void => {
    const source: Int32Array | undefined = body.geometry.userData.automovieSourceVertices;
    const copy: THREE.SkinnedMesh = new THREE.SkinnedMesh();
    copy.userData.automovieMorphRegion = true;
    copy.geometry.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0], 3));
    copy.geometry.userData.automovieSourceVertices = new Int32Array([source?.[0] ?? 0]);
    copy.getVertexPosition = (_index: number, target: THREE.Vector3): THREE.Vector3 => {
      body.getVertexPosition(0, target);
      target.x += shift;
      return target;
    };
    body.add(copy);
  });
});

test("an open pelvic boundary rejects both populated layers", (): void => {
  inspect(prepareHumanSkinTube(false).skin, (update: () => void, top: THREE.Mesh, bottom: THREE.Mesh): void => {
    assert.ok(top.geometry.index!.count && bottom.geometry.index!.count);
    assert.throws(update, (error: unknown): boolean => {
      assert.ok(error instanceof Error && /Garment coverage failed/u.test(error.message));
      assert.ok(error.cause && typeof error.cause === "object" && "regions" in error.cause);
      const { regions } = error.cause;
      assert.ok(Array.isArray(regions));
      const pelvis: AutoMovieArchetypeUnderwear.IRegionReport | undefined = regions.find(
        (region: AutoMovieArchetypeUnderwear.IRegionReport): boolean => region.name === "pelvis",
      );
      assert.ok(pelvis !== undefined && !pelvis.success && pelvis.openings.length > 0);
      // A capture record keeps only the message, so it names the failed evidence.
      assert.ok(error.message.includes(
        `pelvis: ${pelvis.witnesses.failures.length} of ${pelvis.witnesses.count} witnesses failed`,
      ));
      assert.ok(error.message.includes(`${pelvis.openings.length} openings`));
      return true;
    });
    assert.ok(!top.visible && !bottom.visible);
  });
});

test("a changed draw triangle or a damaged final float buffer hides both panels until repaired", (): void => {
  inspect(prepareHumanGarmentTube(), (update: () => void, top: THREE.Mesh, bottom: THREE.Mesh): void => {
    update();
    assert.ok(top.visible && bottom.visible);
    const index: THREE.BufferAttribute = bottom.geometry.index!;
    const first: number = index.getX(0);
    index.setX(0, index.getX(1));
    assert.throws(update, /Changed garment triangle/u);
    assert.ok(!top.visible && !bottom.visible);
    index.setX(0, first);
    const positions: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
      top.geometry.getAttribute("position");
    assert.ok(positions instanceof THREE.BufferAttribute);
    const data: THREE.TypedArray = positions.array;
    assert.ok(data instanceof Float32Array);
    // Damage one uploaded vertex after the fit has supplied valid doubles.
    const set: typeof data.set = data.set;
    data.set = (source: ArrayLike<number>, offset?: number): void => {
      set.call(data, source, offset);
      data[0]! += 0.1;
    };
    assert.throws(update, /Garment coverage failed/u);
    assert.ok(!top.visible && !bottom.visible);
    data.set = set;
    update();
    assert.ok(top.visible && bottom.visible);
  });
});
