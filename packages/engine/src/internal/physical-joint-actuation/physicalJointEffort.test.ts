import type { IAutoMoviePhysicalJointEffort } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { physicalJointEffort } from "./physicalJointEffort";

describe("physicalJointEffort", () => {
  const base: IAutoMoviePhysicalJointEffort.IInput = {
    effort: 0.8,
    time: 1,
    compliance: 0.25,
  };
  // Softened effort is effort × compliance = 0.2 until its deadline, and a
  // recovery multiplies it again: 0.8 × 0.25 × 0.5 = 0.1.
  for (const [label, modification, expected] of [
    ["uses the ordinary effort", {}, 0.8],
    ["uses the override", { override: 0.5 }, 0.5],
    ["softens before the deadline", { softenedEnd: 1.2 }, 0.2],
    ["restores effort at the deadline", { softenedEnd: 1 }, 0.8],
    ["retains ordinary effort after the deadline", { softenedEnd: 0.9 }, 0.8],
    ["combines softening and recovery", { softenedEnd: 2, recovery: 0.5 }, 0.1],
  ] as const)
    it(label, () => {
      const actual: number = physicalJointEffort({ ...base, ...modification });
      assert.ok(Math.abs(actual - expected) <= 1e-12, `${actual} vs ${expected}`);
    });
});
