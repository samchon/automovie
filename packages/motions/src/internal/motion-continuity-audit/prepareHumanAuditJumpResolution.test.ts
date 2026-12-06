import type { IAutoMovieMotionHumanAuditMotion } from "@automovie/interface";

import { resolvedBones } from "../../../../../tooling/test-runner/src/support/motions/resolvedBones";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareHumanAuditJumpResolution } from "./prepareHumanAuditJumpResolution";

/** A head moving along z at 1 m/s that steps at 1.03 s, counting its reads. */
function stepping(step: number): {
  motion: IAutoMovieMotionHumanAuditMotion;
  prepared: () => number;
  reads: () => number;
} {
  let prepared: number = 0;
  let reads: number = 0;
  return {
    motion: {
      end: 2,
      segments: () => [],
      bones: () => {
        ++prepared;
        return (t: number) => {
          ++reads;
          return resolvedBones([["head", { x: 0, y: 1.6, z: t + (t >= 1.03 ? step : 0) }]]);
        };
      },
    },
    prepared: (): number => prepared,
    reads: (): number => reads,
  };
}

describe("prepareHumanAuditJumpResolution", () => {
  test("resolves a step to its size from an instant before it", () => {
    const { motion } = stepping(0.2);
    const jump = prepareHumanAuditJumpResolution(motion, "a", 0.005)(1, 1.125);
    // The steady travel over 1 / (8 × 4⁵) s is under 0.2 mm.
    assert.ok(jump.value >= 0.2 && jump.value <= 0.2 + 2e-4, `${jump.value} m`);
    assert.equal(jump.where, "head");
    assert.ok(jump.time >= 1 && jump.time <= 1.03, `${jump.time} s`);
  });

  test("reads nothing on a continuous path", () => {
    const { motion } = stepping(0);
    assert.deepEqual(prepareHumanAuditJumpResolution(motion, "a", 0.005)(1, 1.125), {
      value: 0,
      time: 1,
      where: "none",
    });
  });

  test("follows only the quarters a step disturbs and stops a smooth path at once", () => {
    const step = stepping(0.2);
    const resolve = prepareHumanAuditJumpResolution(step.motion, "a", 0.005);
    resolve(1, 1.125);
    // Each followed quarter reads its three interior instants. A level follows
    // the step's quarter and those its line prediction moves by at least half
    // the largest departure: the step at 1.03 s lies in quarters 0, 3, 3, 1
    // and 1 of levels 0 to 4, so 1, 3, 3, 3 and 2 quarters are read there.
    // Following all four quarters on every level would read 3 × 341.
    assert.equal(step.reads(), 2 + 3 * (1 + 3 + 3 + 3 + 2));
    resolve(1, 1.125);
    assert.equal(step.prepared(), 1, "one reader for every interval");

    const smooth = stepping(0);
    prepareHumanAuditJumpResolution(smooth.motion, "a", 0.005)(1, 1.125);
    // Both ends and the first level's three, whose path departs nowhere.
    assert.equal(smooth.reads(), 2 + 3);
  });
});
