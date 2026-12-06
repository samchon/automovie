import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanJointTransitionEvaluate } from "./humanJointTransitionEvaluate";

const TOLERANCE: number = 1e-12;

describe("humanJointTransitionEvaluate", () => {
  test("sums the mean and two harmonics at the phase", () => {
    const terms: [number, number, number, number, number] = [5, 2, 3, 0.5, 0.25];
    near(humanJointTransitionEvaluate(terms, 0), 5 + 2 + 0.5);
    near(humanJointTransitionEvaluate(terms, Math.PI / 2), 5 + 3 - 0.5);
    near(humanJointTransitionEvaluate(terms, Math.PI), 5 - 2 + 0.5);
    near(humanJointTransitionEvaluate(terms, Math.PI / 4), 5 + (2 + 3) * Math.SQRT1_2 + 0.25);
  });

  test("is periodic in a full turn and averages to the mean over a turn", () => {
    const terms: [number, number, number, number, number] = [1.5, -0.7, 0.4, 0.3, -0.9];
    near(humanJointTransitionEvaluate(terms, 0.3 + 2 * Math.PI), humanJointTransitionEvaluate(terms, 0.3));
    let sum: number = 0;
    for (let k: number = 0; k < 16; k++) sum += humanJointTransitionEvaluate(terms, (2 * Math.PI * k) / 16);
    near(sum / 16, 1.5);
  });
});

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= TOLERANCE, `${actual} vs ${expected}`);
}
