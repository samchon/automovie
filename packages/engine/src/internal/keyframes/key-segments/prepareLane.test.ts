import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { makeMotionKeyFraction, toMotionKeyFraction } from "../../exact-polynomials/motionKeyFraction";
import type { ILaneInput } from "./ILaneInput";
import { prepareLane } from "./prepareLane";

const spans = (count: number) => Array.from({ length: count }, () => makeMotionKeyFraction(1n));

describe("prepareLane", () => {
  test("keeps exact positions and slopes, and the Akima tangent of a straight line", () => {
    const lane = prepareLane(
      { values: [0, 1, 2], interpolation: [{ type: "pass" }, { type: "pass" }, { type: "pass" }] },
      spans(2),
    );
    assert.deepEqual(lane.positions, [0, 1, 2].map(toMotionKeyFraction));
    assert.deepEqual(lane.slopes, [makeMotionKeyFraction(1n), makeMotionKeyFraction(1n)]);
    assert.deepEqual([lane.incoming, lane.outgoing], [[1, 1, 1], [1, 1, 1]]);
  });

  test("zeroes a pass tangent beside a flat span and keeps the next Akima tangent", () => {
    // Slopes 0 and 1, reflected to [-2, -1 | 0, 1 | 2, 3]: key 2 reads
    // makima(0, 1, 2, 3) = 1.3, and keys 0 and 1 oppose the flat span.
    const lane = prepareLane(
      { values: [0, 0, 1], interpolation: [{ type: "pass" }, { type: "pass" }, { type: "pass" }] },
      spans(2),
    );
    assert.deepEqual(lane.incoming, [0, 0, 1.3]);
    assert.deepEqual(lane.outgoing, [0, 0, 1.3]);
  });

  test("keeps an authored velocity and its after rate on their own sides", () => {
    const input: ILaneInput = {
      values: [0, 1, 0],
      interpolation: [{ type: "stop" }, { type: "velocity", velocity: 2, after: -1 }, { type: "stop" }],
    };
    const lane = prepareLane(input, spans(2));
    assert.deepEqual([lane.incoming, lane.outgoing], [[0, 2, 0], [0, -1, 0]]);
  });

  test("scales a free tangent into the Fritsch–Carlson circle against a held one", () => {
    // α = 3 already reaches the circle α² + β² ≤ 9, so the free β drops to zero.
    const lane = prepareLane(
      { values: [0, 1], interpolation: [{ type: "velocity", velocity: 3 }, { type: "pass" }] },
      spans(1),
    );
    assert.deepEqual([lane.outgoing[0], lane.incoming[1], lane.outgoing[1]], [3, 0, 0]);
  });

  test("reads a single key without tangents", () => {
    const lane = prepareLane({ values: [4], interpolation: [{ type: "pass" }] }, []);
    assert.deepEqual([lane.slopes, lane.incoming, lane.outgoing], [[], [0], [0]]);
  });
});
