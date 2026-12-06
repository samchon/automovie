import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanBodyFrameSkeletalAnkleForward } from "./humanBodyFrameSkeletalAnkleForward";

const TOLERANCE: number = 1e-12;

describe("humanBodyFrameSkeletalAnkleForward", () => {
  test("is affine in fat and muscularity with no interaction between them", () => {
    const base: number = humanBodyFrameSkeletalAnkleForward(0, 0, 1);
    const fat: number = humanBodyFrameSkeletalAnkleForward(1, 0, 1) - base;
    const muscle: number = humanBodyFrameSkeletalAnkleForward(0, 1, 1) - base;
    near(humanBodyFrameSkeletalAnkleForward(0.4, 0.7, 1), base + 0.4 * fat + 0.7 * muscle);
    near(humanBodyFrameSkeletalAnkleForward(-0.5, 2, 1), base - 0.5 * fat + 2 * muscle);
  });

  test("moves the ankle forward with more soft tissue", () => {
    assert.ok(humanBodyFrameSkeletalAnkleForward(1, 0, 1) > humanBodyFrameSkeletalAnkleForward(0, 0, 1));
    assert.ok(humanBodyFrameSkeletalAnkleForward(0, 1, 1) > humanBodyFrameSkeletalAnkleForward(0, 0, 1));
  });

  test("multiplies the whole offset by the unit scale", () => {
    near(humanBodyFrameSkeletalAnkleForward(0.3, 0.2, 1000), 1000 * humanBodyFrameSkeletalAnkleForward(0.3, 0.2, 1));
  });
});

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= TOLERANCE * Math.max(1, Math.abs(expected)), `${actual} vs ${expected}`);
}
