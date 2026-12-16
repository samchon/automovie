import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { adjacentFloat64 } from "../../binary64/binary64Operations";
import { finiteBinary64Grid } from "../../binary64/finiteBinary64Grid";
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
    slopes: values.slice(1).map((value: number, i: number): ILane["slopes"][number] => toMotionKeyFraction(value - values[i]!)),
  };
}

describe("feasibleMotionKeyTangent", (): void => {
  test("reports the full interval when the opposite tangent equals the slope", (): void => {
    for (const speed of [1, -1, Number.MIN_VALUE, -Number.MIN_VALUE]) {
      const prepared: ILane = lane([0, speed], [
        { type: "velocity", velocity: 0 },
        { type: "velocity", velocity: speed },
      ], [0, speed], [0, 0]);
      const range: ReturnType<typeof feasibleMotionKeyTangent> = feasibleMotionKeyTangent(prepared, 0, "velocity");
      assert.ok(range !== null);
      // At four times the mean the derivative is speed * (2 - 3u)^2.
      assert.equal(range.low, Math.min(0, 4 * speed));
      assert.equal(range.high, Math.max(0, 4 * speed));
    }
  });

  test("returns the widest representable interval even beside cancellation", (): void => {
    for (const held of [3 + 2 ** -51, 3.5, 4 - 2 ** -51, 4]) {
      const prepared: ILane = lane([0, 1], [
        { type: "velocity", velocity: 0 },
        { type: "velocity", velocity: held },
      ], [0, held], [0, 0]);
      const range: ReturnType<typeof feasibleMotionKeyTangent> = feasibleMotionKeyTangent(prepared, 0, "velocity");
      assert.ok(range !== null);
      // Independent power-basis check of q(u) = A*u^2 + B*u + x.
      // These held rates place the minimum strictly inside the span.
      function accepted(value: number): boolean {
        const [x, h, unit]: bigint[] = finiteBinary64Grid([value, held, 1]);
        const a: bigint = 3n * (x! + h! - 2n * unit!);
        const b: bigint = 6n * unit! - 4n * x! - 2n * h!;
        assert.ok(b < 0n && -b < 2n * a);
        return 4n * a * x! >= b * b;
      }
      assert.ok(accepted(range.low));
      assert.ok(accepted(range.high));
      assert.ok(!accepted(adjacentFloat64(range.low, false)));
      assert.ok(!accepted(adjacentFloat64(range.high, true)));
    }
  });

  test("clips an overflowing upper endpoint and retains only zero on a flat span", (): void => {
    for (const value of [0, Number.MAX_VALUE]) {
      const prepared: ILane = lane([0, value], [
        { type: "velocity", velocity: 1 },
        { type: "stop" },
      ], [0, 0], [1, 0]);
      const range: ReturnType<typeof feasibleMotionKeyTangent> = feasibleMotionKeyTangent(prepared, 0, "velocity");
      assert.ok(range !== null);
      assert.equal(range.low, 0);
      assert.equal(range.high, value);
    }
  });

  test("bounds an after rate against a held zero tangent by [0, 3Δ/T], mirrored on a falling span", (): void => {
    const falling: ILane = lane([0, 1, 0], [{ type: "stop" }, { type: "velocity", velocity: 2, after: 1 }, { type: "stop" }], [0, 2, 0], [0, 1, 0]);
    assert.deepEqual(feasibleMotionKeyTangent(falling, 1, "after"), { low: -3, high: 0 });
    assert.deepEqual(feasibleMotionKeyTangent(falling, 1, "velocity"), { low: 0, high: 3 });
  });

  test("reads the ellipse α = ((6 - β) ± √(3β(4 - β)))/2 against a held tangent above 3Δ/T", (): void => {
    const steep: ILane = lane([0, 1], [{ type: "velocity", velocity: 5 }, { type: "pass" }], [0, 3.5], [5, 3.5]);
    const range: ReturnType<typeof feasibleMotionKeyTangent> = feasibleMotionKeyTangent(steep, 0, "velocity");
    assert.ok(range !== null);
    const radius: number = Math.sqrt(3 * 3.5 * 0.5);
    assert.ok(Math.abs(range.low - (2.5 - radius) / 2) <= 1e-15);
    assert.ok(Math.abs(range.high - (2.5 + radius) / 2) <= 1e-15);
  });

  test("finds no rate against a held tangent beyond 4Δ/T or one opposing the slope", (): void => {
    const beyond: ILane = lane([0, 1], [{ type: "velocity", velocity: 5 }, { type: "pass" }], [0, 4.5], [5, 4.5]);
    assert.equal(feasibleMotionKeyTangent(beyond, 0, "velocity"), null);
    const opposing: ILane = lane([0, 1], [{ type: "velocity", velocity: 5 }, { type: "pass" }], [0, -1], [5, -1]);
    assert.equal(feasibleMotionKeyTangent(opposing, 0, "velocity"), null);
  });

  test("intersects both neighbours' ranges and finds none for a pass key", (): void => {
    const both: ILane = lane([0, 1, 3], [{ type: "pass" }, { type: "velocity", velocity: 9 }, { type: "pass" }], [0, 9, 0], [0, 9, 0]);
    // Left span Δ = 1 allows [0, 3]; right span Δ = 2 allows [0, 6].
    assert.deepEqual(feasibleMotionKeyTangent(both, 1, "velocity"), { low: 0, high: 3 });
    assert.equal(feasibleMotionKeyTangent(both, 0, "velocity"), null);
  });
});
