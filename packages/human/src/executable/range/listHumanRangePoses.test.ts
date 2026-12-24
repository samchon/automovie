import type { IAutoMovieBone, IAutoMovieJointConstraint, IAutoMovieSkeleton } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { listHumanRangePoses } from "./listHumanRangePoses";

function bone(
  name: IAutoMovieBone["bone"],
  parent: IAutoMovieBone["bone"] | null,
  constraint: IAutoMovieJointConstraint | null,
): IAutoMovieBone {
  return {
    bone: name, parent, constraint,
    rest: { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
  };
}

const SKELETON: IAutoMovieSkeleton = {
  id: "range",
  bones: [
    bone("hips", null, null),
    bone("spine", "hips", { flexion: { min: -20, max: 40 }, abduction: { min: 5, max: 15 }, twist: null }),
    bone("rightLowerLeg", "hips", { flexion: { min: 0, max: 140 }, abduction: null, twist: null }),
  ],
};

describe("listHumanRangePoses", () => {
  test("takes each axis to both ends and each joint to its corners", () => {
    const poses = listHumanRangePoses(SKELETON, ["hips", "spine", "chest", "rightLowerLeg"], 0);
    assert.deepEqual(poses.map(({ name, joints: [joint] }) => [name, joint!.flexion, joint!.abduction, joint!.twist]), [
      ["spine.flexion.min", -20, 5, null],
      ["spine.flexion.max", 40, 5, null],
      ["spine.abduction.min", 0, 5, null],
      ["spine.abduction.max", 0, 15, null],
      ["spine.corner0", -20, 5, null],
      ["spine.corner1", 40, 5, null],
      ["spine.corner2", -20, 15, null],
      ["spine.corner3", 40, 15, null],
      ["rightLowerLeg.flexion.min", 0, null, null],
      ["rightLowerLeg.flexion.max", 140, null, null],
    ]);
  });

  test("mixes all joints within their ranges, the same way each time", () => {
    const mixed = (): ReturnType<typeof listHumanRangePoses> =>
      listHumanRangePoses(SKELETON, ["spine", "rightLowerLeg"], 60).filter(({ name }) => name.startsWith("mixture"));
    const poses = mixed();
    assert.equal(poses.length, 60);
    assert.deepEqual(poses, mixed());
    const knees: number[] = poses.map(({ joints }) => joints[1]!.flexion!);
    assert.ok(knees.every((angle) => angle >= 0 && angle <= 140));
    assert.ok(knees.includes(0) && knees.includes(140));
    assert.ok(knees.some((angle) => angle > 0 && angle < 140));
  });
});
