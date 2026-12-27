import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieMeshSkin, IAutoMovieSkinRig, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { DEFAULT_JOINT_AXES } from "../../internal/humanoid-rom/DEFAULT_JOINT_AXES";
import { createHumanHingeRig } from "../../internal/test/skin-rig/createHumanHingeRig";
import { prepareHumanJointSkinLoss } from "./prepareHumanJointSkinLoss";

const AT: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

const { rig: RIG }: IAutoMovieSkinRig = createHumanHingeRig("hips", DEFAULT_JOINT_AXES.flexion, [
  { link: "spine", parent: "hips", at: AT },
  { link: "chest", parent: "spine", at: AT },
]);

/** Corners round the tube and rings along it. */
const [ROUND, RINGS] = [12, 5];

/** A tube of 1 m radius whose weight passes from the hips to the chest along it. */
const TUBE: { positions: number[]; indices: number[]; skin: IAutoMovieMeshSkin } = {
  positions: Array.from({ length: ROUND * RINGS }, (_, v) => {
    const angle: number = (2 * Math.PI * (v % ROUND)) / ROUND;
    return [AutoMovieGeometryMath.cos(angle), Math.floor(v / ROUND) - 2, AutoMovieGeometryMath.sin(angle)];
  }).flat(),
  indices: Array.from({ length: ROUND * (RINGS - 1) }, (_, q) => {
    const [ring, k] = [Math.floor(q / ROUND) * ROUND, q % ROUND];
    const [a, b] = [ring + k, ring + ((k + 1) % ROUND)];
    return [a, a + ROUND, b, b, a + ROUND, b + ROUND];
  }).flat(),
  skin: {
    joints: ["hips", "chest"],
    influences: 2,
    boneIndices: Array.from({ length: ROUND * RINGS }, () => [0, 1]).flat(),
    weights: Array.from({ length: ROUND * RINGS }, (_, v) => {
      const chest: number = Math.floor(v / ROUND) / (RINGS - 1);
      return [1 - chest, chest];
    }).flat(),
  },
};

function moved(to: (x: number, y: number, z: number) => readonly number[]): number[] {
  return Array.from({ length: TUBE.positions.length / 3 }, (_, v) =>
    to(TUBE.positions[3 * v]!, TUBE.positions[3 * v + 1]!, TUBE.positions[3 * v + 2]!)).flat();
}

describe("prepareHumanJointSkinLoss", () => {
  test("loses nothing at rest or in a rigid motion", () => {
    // The chest rides the spine, so the skin between the hips and the chest is the spine's too.
    for (const joint of ["spine", "chest"] as const) {
      const read = prepareHumanJointSkinLoss(TUBE, RIG, joint)!;
      for (const posed of [TUBE.positions, moved((x, y, z) => [5 - y, x, z + 3])]) {
        const { hull, lost, turned } = read(posed);
        assert.ok(Math.abs(hull - 1) < 1e-9);
        assert.deepEqual([lost, turned], [0, 0]);
      }
    }
  });

  test("reads a tube pinched along one direction by the cube root of what is left", () => {
    const read = prepareHumanJointSkinLoss(TUBE, RIG, "chest")!;
    assert.ok(Math.abs(read(moved((x, y, z) => [x / 8, y, z])).hull - 0.5) < 1e-9);
    assert.ok(read(moved((_, y, z) => [0, y, z])).hull < 1e-6);
  });

  test("counts the area that is squeezed away and the skin that folds onto itself", () => {
    const read = prepareHumanJointSkinLoss(TUBE, RIG, "chest")!;
    assert.ok(Math.abs(read(moved((x, y, z) => [x, y / 10, z])).lost - 1) < 1e-9);
    // The upper of the two bands turns down over the lower.
    const folded = read(moved((x, y, z) => [x, -Math.abs(y), z]));
    assert.equal(folded.lost, 0);
    // Along the crease each edge claims a third of the half quad on either side, of two quads.
    assert.ok(Math.abs(folded.turned - 1 / 6) < 1e-9);
  });

  test("reads no joint that bends no skin", () => {
    assert.equal(prepareHumanJointSkinLoss(TUBE, RIG, "hips"), null);
  });
});
