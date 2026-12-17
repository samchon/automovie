import type { IAutoMovieVector3 } from "@automovie/interface";
import {
  AutoMovieRenderSceneLayout,
  type IAutoMovieRenderDrawScene,
  type IAutoMovieRenderModelObject,
} from "@automovie/render";
import assert from "node:assert/strict";
import * as THREE from "three";
import { expect, test } from "vitest";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeFlower } from "../../nature/AutoMovieArchetypeFlower";
import { AutoMovieArchetypeGrass } from "../../nature/AutoMovieArchetypeGrass";
import { AutoMovieArchetypeShrub } from "../../nature/AutoMovieArchetypeShrub";
import { AutoMovieArchetypeTree } from "../../nature/AutoMovieArchetypeTree";
import { subjects } from "../subjects";
import { PLANT_FOCUS_READERS } from "./PLANT_FOCUS_READERS";
import type { ArchetypeFocusReader } from "./capture-subjects/ArchetypeFocusReader";

type Frames = ReturnType<ArchetypeFocusReader>;

const SEEDS: readonly number[] = Array.from({ length: 24 }, (_, seed) => seed);

/** Metres: three stores vertices as binary32. */
const NEAR: number = 1e-5;

test("puts a tree's foot, fork and limb on its wood and its crown edge on the outline", (): void => {
  for (const kind of AutoMovieArchetypeTree.KINDS)
    for (const seed of SEEDS) {
      const tree = requireArchetypeFixture(AutoMovieArchetypeTree.create({ kind, branches: 2 }, seed));
      const { height, dbh, crownBase, branchHeight, branchLength } = tree.dimensions;
      const { foot, fork, limb, crownEdge, crownInside }: Frames = measure(tree, "tree");
      near(foot!.point, { x: 0, y: 0, z: dbh! / 2 });
      near(fork!.point, { x: 0, y: branchHeight!, z: dbh! / 2 });
      near(limb!.point, { x: 0, y: branchHeight!, z: (dbh! / 2 + branchLength!) / 2 });
      const base: number = height! * crownBase!;
      near(crownInside!.point, { x: 0, y: (base + height!) / 2, z: 0 }, 0.01 * height!);
      const reach: number = (height! - base) / 2;
      assert.ok(Math.abs(crownEdge!.point.x - reach) < 0.02 * reach);
    }
});

test("gives no fork to a tree without branches", (): void => {
  const bare = requireArchetypeFixture(AutoMovieArchetypeTree.create({ kind: "whiteOak" }));
  expect(Object.keys(measure(bare, "tree")).sort()).toEqual(["crownEdge", "crownInside", "foot"]);
});

// The crown's 18 longitudes straddle the +X axis, 10 degrees to either side.
test("puts a shrub's crown edge on its drawn outline", (): void => {
  for (const seed of SEEDS) {
    const shrub = requireArchetypeFixture(AutoMovieArchetypeShrub.create({}, seed));
    const { crownEdge, crownInside }: Frames = measure(shrub, "shrub");
    const { width, height } = shrub.dimensions;
    assert.ok(Math.abs(crownEdge!.point.x - (width! / 2) * Math.cos(Math.PI / 18)) < NEAR);
    assert.ok(crownInside!.point.y > 0 && crownInside!.point.y < height!);
  }
});

test("looks at a flower's bloom along its normal and holds the whole bloom", (): void => {
  for (const seed of SEEDS) {
    const flower = requireArchetypeFixture(AutoMovieArchetypeFlower.create({}, seed));
    const { height, bloom } = flower.dimensions;
    const frames: Frames = measure(flower, "flower");
    // The bloom's top edge is at the drawn height and its face leans 45 degrees toward +Z.
    const tilt: number = Math.SQRT1_2;
    near(frames.bloom!.point, { x: 0, y: height! - (bloom! / 2) * tilt, z: 0 }, 0.001);
    near(frames.bloom!.direction, { x: 0, y: tilt, z: tilt }, 1e-3);
    assert.ok(Math.abs(frames.bloom!.size - bloom! / 2) < NEAR);
    assert.ok(frames.blade!.point.y < frames.bloom!.point.y);
  }
});

test("puts a clump's tuft on the ground and its blade on one leaf", (): void => {
  for (const seed of SEEDS) {
    const grass = requireArchetypeFixture(AutoMovieArchetypeGrass.create({}, seed));
    const { tuft, blade }: Frames = measure(grass, "grass");
    near(tuft!.point, { x: 0, y: 0, z: 0 }, 0.02 * grass.dimensions.width!);
    // A blade leans pi / 7 from upright, so its middle stands at half its rise.
    const rise: number = Math.cos(Math.PI / 7) * grass.dimensions.blade!;
    assert.ok(Math.abs(blade!.point.y - rise / 2) < NEAR);
    assert.ok(2 * blade!.size >= grass.dimensions.blade!);
  }
});

test("gives the same frames to the same plant and seed", (): void => {
  const build = (): AutoMovieArchetype =>
    requireArchetypeFixture(AutoMovieArchetypeTree.create({ kind: "douglasFir", branches: 3 }, 11));
  assert.deepEqual(measure(build(), "tree"), measure(build(), "tree"));
});

test("offers each plant's focus frames as views at its place in the set", async (): Promise<void> => {
  const scenes: ReturnType<typeof subjects> = subjects();
  for (const [name, feature, part] of [
    ["trees", "focus/tree-branched/fork", "branch0"],
    ["shrub", "focus/shrub/crownEdge", "crown"],
    ["flower", "focus/flower-bent/bloom", "rays"],
    ["grass", "focus/grass/blade", "blade-0"],
  ] as const) {
    const draw: IAutoMovieRenderDrawScene = await scenes[name]!.create();
    try {
      const { target, position } = draw.views![feature]!(0);
      const member: THREE.Object3D = draw.scene.getObjectByName(feature.split("/")[1]!)!;
      const box: THREE.Box3 = new THREE.Box3().setFromObject(member.getObjectByName(part)!, true);
      assert.ok(box.distanceToPoint(vector(target)) < 1e-4, feature);
      assert.ok(vector(position).distanceTo(vector(target)) > draw.camera.near, feature);
    } finally {
      draw.dispose?.();
    }
  }
});

/** A plant's frames in its own space. */
function measure(archetype: AutoMovieArchetype, family: keyof typeof PLANT_FOCUS_READERS): Frames {
  const built: IAutoMovieRenderModelObject = AutoMovieRenderSceneLayout.buildModel(archetype);
  built.object.updateMatrixWorld(true);
  return PLANT_FOCUS_READERS[family](built.parts);
}

function vector({ x, y, z }: Readonly<IAutoMovieVector3>): THREE.Vector3 {
  return new THREE.Vector3(x, y, z);
}

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3, within: number = NEAR): void {
  assert.ok(
    vector(actual).distanceTo(vector(expected)) < within,
    `${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`,
  );
}
