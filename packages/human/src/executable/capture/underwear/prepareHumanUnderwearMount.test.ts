import { AutoMovieCompiler } from "@automovie/compiler";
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

import { HUMAN_TEST_PEOPLE } from "../../../internal/test/people/HUMAN_TEST_PEOPLE";
import { humanTestSharedStore } from "../../../internal/test/skin-rig/humanTestSharedStore";
import { prepareHumanMasterSkin } from "../../../internal/test/skin-rig/prepareHumanMasterSkin";
import { bindHumanTube } from "../../../internal/test/skin-rig/bindHumanTube";
import type { IHumanUnderwearMount } from "./IHumanUnderwearMount";
import { describeHumanGarmentCoverage } from "./describeHumanGarmentCoverage";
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
    const shared = humanTestSharedStore.acquire();
    releases.push(() => humanTestSharedStore.release());
    const compiler: AutoMovieCompiler = new AutoMovieCompiler({ shared });
    releases.push(() => compiler.close());
    skin = prepareHumanMasterSkin(HUMAN_TEST_PEOPLE.averageWoman);
    const template = AutoMovieRenderPreparedModel.prepare(skin.model);
    releases.push(() => template.dispose());
    instance = template.instantiate();
    releases.push(() => instance.dispose());
    const body: THREE.Object3D | undefined = instance.model.parts.get("body");
    assert.ok(body instanceof THREE.SkinnedMesh);
    // The foremost point beside the midline just above the hip joints.
    const hip: number = skin.restBones.find(({ bone }) => bone === "leftUpperLeg")!.worldPosition.y;
    const pelvis: THREE.Vector3 = new THREE.Vector3(-Infinity, 0, 0);
    const point: THREE.Vector3 = new THREE.Vector3();
    for (const part of [body, ...body.children]) {
      if (!(part instanceof THREE.SkinnedMesh)) continue;
      const read = part.getVertexPosition.bind(part);
      for (let i: number = 0; i < part.geometry.getAttribute("position").count; ++i) {
        read(i, point);
        if (point.y > hip && point.y < hip + 0.03 && Math.abs(point.z) < 0.02 && point.x > pelvis.x)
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
    mount = prepareHumanUnderwearMount(skin, instance, CHOICE, undefined, compiler);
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
    let firstError: unknown;
    let hasError: boolean = false;
    for (const release of releases.reverse()) {
      try {
        release();
      } catch (error) {
        if (!hasError) {
          firstError = error;
          hasError = true;
        }
      }
    }
    if (hasError) throw firstError;
  });

  function shown(): void {
    const report: IAutoMovieGarmentStretchFit.IReport = mount.update();
    assert.ok(report.success, describeHumanGarmentCoverage(report));
    assert.ok(top.visible && bottom.visible);
  }

  function hidden(reason: RegExp): void {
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

  it("draws both layers over an uncovered pelvis and names its area", (): void => {
    assert.ok(top.geometry.index!.count && bottom.geometry.index!.count);
    pull = 0.1;
    const report: IAutoMovieGarmentStretchFit.IReport = mount.update();
    assert.ok(top.visible && bottom.visible && !report.success);
    const pelvis = report.regions.find(({ name }) => name === "pelvis");
    assert.ok(pelvis && !pelvis.success && pelvis.uncovered > 0);
    assert.ok(describeHumanGarmentCoverage(report).includes(`pelvis: ${pelvis.uncovered.toPrecision(6)} uncovered`));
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

  it("refuses a set without a colour", (): void => {
    refuse(skin, { ...CHOICE, color: "red" }, /Cannot resolve the fitted sports set: .*color/u);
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
  const instance = template.instantiate();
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
  refuse(bindHumanTube(false).skin, CHOICE,
    /Cannot (?:measure the wearer|resolve the fitted sports set)|Garment coverage failed/u);
}, 900_000);
