import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { toMotionKeyFraction } from "../../exact-polynomials/motionKeyFraction";
import type { ILane } from "./ILane";
import { feasibleMotionKeyTangent } from "./feasibleMotionKeyTangent";

function lane(values: number[], interpolation: ILane["interpolation"], incoming: number[], outgoing: number[]): ILane {
  return {
    values,
    interpolation,
    incoming,
    outgoing,
    positions: values.map(toMotionKeyFraction),
    slopes: values.slice(1).map((value, i) => toMotionKeyFraction(value - values[i]!)),
  };
}

describe("feasibleMotionKeyTangent", () => {
  test("bounds an after rate against a held zero tangent by [0, 3Δ/T], mirrored on a falling span", () => {
    const falling = lane([0, 1, 0], [{ type: "stop" }, { type: "velocity", velocity: 2, after: 1 }, { type: "stop" }], [0, 2, 0], [0, 1, 0]);
    assert.deepEqual(feasibleMotionKeyTangent(falling, 1, "after"), { low: -3, high: 0 });
    assert.deepEqual(feasibleMotionKeyTangent(falling, 1, "velocity"), { low: 0, high: 3 });
  });

  test("reads the ellipse α = ((6 - β) ± √(3β(4 - β)))/2 against a held tangent above 3Δ/T", () => {
    const steep = lane([0, 1], [{ type: "velocity", velocity: 5 }, { type: "pass" }], [0, 3.5], [5, 3.5]);
    const range = feasibleMotionKeyTangent(steep, 0, "velocity");
    assert.ok(range !== null);
    const radius: number = Math.sqrt(3 * 3.5 * 0.5);
    assert.ok(Math.abs(range.low - (2.5 - radius) / 2) <= 1e-15);
    assert.ok(Math.abs(range.high - (2.5 + radius) / 2) <= 1e-15);
  });

  test("finds no rate against a held tangent beyond 4Δ/T or one opposing the slope", () => {
    const beyond = lane([0, 1], [{ type: "velocity", velocity: 5 }, { type: "pass" }], [0, 4.5], [5, 4.5]);
    assert.equal(feasibleMotionKeyTangent(beyond, 0, "velocity"), null);
    const opposing = lane([0, 1], [{ type: "velocity", velocity: 5 }, { type: "pass" }], [0, -1], [5, -1]);
    assert.equal(feasibleMotionKeyTangent(opposing, 0, "velocity"), null);
  });

  test("intersects both neighbours' ranges and finds none for a pass key", () => {
    const both = lane([0, 1, 3], [{ type: "pass" }, { type: "velocity", velocity: 9 }, { type: "pass" }], [0, 9, 0], [0, 9, 0]);
    // Left span Δ = 1 allows [0, 3]; right span Δ = 2 allows [0, 6].
    assert.deepEqual(feasibleMotionKeyTangent(both, 1, "velocity"), { low: 0, high: 3 });
    assert.equal(feasibleMotionKeyTangent(both, 0, "velocity"), null);
  });
});
