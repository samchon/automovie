import { AutoMovieArchetypeUnderwear } from "@automovie/archetypes";
import type {
  IAutoMovieGarmentStretchFit,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanUnderwear,
} from "@automovie/interface";
import {
  AutoMovieRenderPreparedModel,
  type IAutoMovieRenderModelInstance,
} from "@automovie/render";
import assert from "node:assert/strict";
import * as THREE from "three";
import { afterAll, beforeAll, describe, it } from "vitest";

import { AutoMovieHumanGarmentWearer } from "../../../generation/body/measurement/AutoMovieHumanGarmentWearer";
import { profileGarmentStandoff } from "../../../internal/test/skin-rig/profileGarmentStandoff";
import { prepareHumanGarmentTube } from "../../../internal/test/skin-rig/prepareHumanGarmentTube";
import { prepareHumanSkinTube } from "../../../internal/test/skin-rig/prepareHumanSkinTube";
import type { IHumanUnderwearMount } from "./IHumanUnderwearMount";
import { HUMAN_CAPTURE_KNIT } from "./HUMAN_CAPTURE_KNIT";
import { prepareHumanUnderwearMount } from "./prepareHumanUnderwearMount";

const CHOICE = { bottom: "boxerBriefs", top: "bra", color: "#124155" } as const;

describe("prepareHumanUnderwearMount", (): void => {
  const releases: (() => void)[] = [];
  let skin: IAutoMovieHumanPreparedSkin;
  let instance: IAutoMovieRenderModelInstance;
  let mount: IHumanUnderwearMount;
  let top: THREE.Mesh<THREE.BufferGeometry>;
  let bottom: THREE.Mesh<THREE.BufferGeometry>;
  /** How far the drawn copy of one skin vertex lies from its original. */
  let shift: number = 0;
  /** How far one vertex on the front of the pelvis is pulled out. */
  let pull: number = 0;

  // One body carries the fitted set through every case that leaves it whole.
  beforeAll((): void => {
    skin = prepareHumanGarmentTube();
    const template = AutoMovieRenderPreparedModel.prepare(skin.model);
    releases.push(() => template.dispose());
    instance = template.instantiate(skin.jointAxes, skin.restFrames);
    releases.push(() => instance.dispose());
    const body: THREE.Object3D | undefined = instance.model.parts.get("body");
    assert.ok(body instanceof THREE.SkinnedMesh);
    const pelvis: THREE.Vector3 = new THREE.Vector3(-Infinity, 0, 0);
    const point: THREE.Vector3 = new THREE.Vector3();
    for (const part of [body, ...body.children]) {
      if (!(part instanceof THREE.SkinnedMesh)) continue;
      const read = part.getVertexPosition.bind(part);
      for (let i: number = 0; i < part.geometry.getAttribute("position").count; ++i) {
        read(i, point);
        if (point.y > 0.91 && point.y < 0.95 && Math.abs(point.z) < 0.01 && point.x > pelvis.x)
          pelvis.copy(point);
      }
      part.getVertexPosition = (index: number, target: THREE.Vector3): THREE.Vector3 => {
        read(index, target);
        if (target.distanceTo(pelvis) < 1e-6) target.x += pull;
        return target;
      };
    }
    assert.ok(pelvis.x > 0);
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
    mount = prepareHumanUnderwearMount(skin, instance, CHOICE);
    releases.push(() => mount.dispose());
    const model: THREE.Object3D = instance.model.object;
    model.updateMatrixWorld(true);
    const bra: THREE.Object3D | undefined = model.getObjectByName("underwear.bra");
    const briefs: THREE.Object3D | undefined = model.getObjectByName("underwear.boxerBriefs");
    assert.ok(bra instanceof THREE.Mesh && briefs instanceof THREE.Mesh);
    [top, bottom] = [bra, briefs];
    assert.ok(!top.visible && !bottom.visible);
  }, 900_000);
  afterAll((): void => {
    for (const release of releases.reverse()) release();
  });

  let diagnostic: string | undefined;
  function shown(): void {
    try {
      mount.update();
    } catch (error) {
      const wearer = AutoMovieHumanGarmentWearer.prepare(skin);
      if (!wearer.success || !(error instanceof Error)) throw error;
      diagnostic ??= profileGarmentStandoff(wearer.value.neutral, [top, bottom].map(({ name, geometry }) => ({
        name: name.slice("underwear.".length),
        positions: geometry.getAttribute("position").array, indices: geometry.index!.array,
      })), AutoMovieArchetypeUnderwear.COVERAGE, HUMAN_CAPTURE_KNIT.support.clearance);
      throw new Error(diagnostic + " " + error.message, { cause: error });
    }
    assert.ok(top.visible && bottom.visible);
  }

  function hidden(reason: RegExp | ((error: unknown) => boolean)): void {
    assert.throws(() => mount.update(), reason);
    assert.ok(!top.visible && !bottom.visible);
  }

  it("needs a drawn seam copy to agree with its original even outside both panels", (): void => {
    shown();
    shift = 0.001;
    hidden(/Divergent garment skin copies/u);
    shift = 0;
    shown();
  });

  it("hides both layers over an uncovered pelvis and names its area", (): void => {
    assert.ok(top.geometry.index!.count && bottom.geometry.index!.count);
    pull = 0.1;
    hidden((error: unknown): boolean => {
      assert.ok(error instanceof Error && /Garment coverage failed/u.test(error.message));
      const { regions } = error.cause as IAutoMovieGarmentStretchFit.IReport;
      const pelvis = regions.find(({ name }) => name === "pelvis");
      assert.ok(pelvis && !pelvis.success && pelvis.uncovered > 0);
      // A capture record keeps only the message, so it names the failed evidence.
      assert.ok(error.message.includes(`pelvis: ${pelvis.uncovered.toPrecision(6)} uncovered`));
      return true;
    });
    pull = 0;
    shown();
  });

  it("hides both layers until a changed triangle or a replaced draw buffer is repaired", (): void => {
    const index: THREE.BufferAttribute = bottom.geometry.index!;
    const first: number = index.getX(0);
    index.setX(0, index.getX(1));
    hidden(/Changed garment triangle/u);
    index.setX(0, first);
    const positions = top.geometry.getAttribute("position");
    assert.ok(positions instanceof THREE.BufferAttribute);
    const { array } = positions;
    positions.array = array.slice();
    hidden(/Invalid garment draw binding/u);
    positions.array = array;
    shown();
  });

  it("hides both layers once the rest shape they were fitted to has changed", (): void => {
    shown();
    instance.applyShape({ positions: new Map([["body", skin.bodyMesh.positions]]) });
    assert.ok(instance.shapeRevision > 0);
    hidden(/Changed garment rest shape/u);
  });
});

/** Expect that a choice never shows a layer on a skin. */
function refuse(
  skin: IAutoMovieHumanPreparedSkin,
  choice: IAutoMovieHumanUnderwear,
  reason: RegExp,
): void {
  const template = AutoMovieRenderPreparedModel.prepare(skin.model);
  const instance = template.instantiate(skin.jointAxes, skin.restFrames);
  try {
    assert.throws(() => prepareHumanUnderwearMount(skin, instance, choice).update(), reason);
    instance.model.object.traverse(({ name, visible }) =>
      assert.ok(!name.startsWith("underwear.") || !visible));
  } finally {
    instance.dispose();
    template.dispose();
  }
}

it("draws nothing on a body whose pelvis is open", (): void => {
  refuse(prepareHumanSkinTube(false).skin, CHOICE,
    /Cannot (?:measure the wearer|resolve the fitted sports set)|Garment coverage failed/u);
}, 900_000);

it("refuses a set that leaves a region bare or has no colour", (): void => {
  const skin = prepareHumanGarmentTube();
  refuse(skin, { top: "none", bottom: "none", color: "#183046" }, /chest: No layer .*pelvis: No layer/u);
  refuse(skin, { ...CHOICE, color: "red" }, /Cannot resolve the fitted sports set: .*color/u);
}, 900_000);
