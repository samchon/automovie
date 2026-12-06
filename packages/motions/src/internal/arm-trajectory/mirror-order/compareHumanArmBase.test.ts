import type { IAutoMovieMotionHumanColliders, IAutoMoviePose } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IHumanArmBase } from "../kinematics/IHumanArmBase";
import { compareHumanArmBase } from "./compareHumanArmBase";

describe("compareHumanArmBase", () => {
  const pose = (x: number | null): IAutoMoviePose => ({
    skeleton: "human",
    root:
      x === null
        ? null
        : {
            translation: { x, y: 0.9, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
            scale: { x: 1, y: 1, z: 1 },
          },
    joints: [],
  });
  const collider = (x: number): IAutoMovieMotionHumanColliders.IPlaced => ({
    bone: "hips",
    pose: { position: { x, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    shapes: [],
  });
  const base = (x: number | null, others: number[]): IHumanArmBase => ({
    pose: pose(x),
    others: others.map(collider),
  });

  test("the pose decides before the other bodies' colliders", () => {
    assert.equal(compareHumanArmBase(base(0, [9]), base(1, [-9])), -1);
    assert.equal(compareHumanArmBase(base(null, [9]), base(0, [])), -1);
  });

  test("the colliders are read in their listed order, fewer first", () => {
    assert.equal(compareHumanArmBase(base(0, [-1, 5]), base(0, [1, -5])), -1);
    assert.equal(compareHumanArmBase(base(0, [1]), base(0, [1, -5])), -1);
    assert.equal(compareHumanArmBase(base(0, [1, 2]), base(0, [1, 2])), 0);
  });

  test("reads no rest, tip or per-arm view", () => {
    assert.equal(
      compareHumanArmBase({ ...base(0, [1]), rests: [collider(7)], tip: pose(5) }, base(0, [1])),
      0,
    );
  });
});
