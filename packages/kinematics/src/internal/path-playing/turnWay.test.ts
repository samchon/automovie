import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { turnWay } from "./turnWay";

test.each([8, 16])("%i ordered spans share the attitude bound with the lower length", (count) => {
  const times = Float64Array.from({ length: count + 1 }, (_, i) => i);
  const clock: IAutoMovieStagedCurve = {
    kind: "scalar", width: 1, times,
    coefficients: Float64Array.from({ length: count * 4 }, (_, i) =>
      i % 4 === 0 ? i / 4 : i % 4 === 1 ? 1 : 0),
  };
  const coefficients = Float64Array.from({ length: count * 16 }, (_, i) => i % 16 === 12 ? 1 : 0);
  let reads = 0;
  const result = turnWay({
    kind: "attitude", width: 4, times,
    get coefficients() { ++reads; return coefficients; },
  }, null, [], clock, 0, 0.001);
  assert.ok(typeof result !== "number");
  assert.equal(result.error, 0);
  assert.deepEqual(result.curve.times, times);
  assert.deepEqual(result.curve.coefficients, coefficients);
  // Two endpoint values and rates, two chord ends and one bound per span.
  assert.ok(reads <= (2 * 8 + 2 * 4 + 1) * count, String(reads));
});

test("a turn at the next representable second leaves the preceding attitude intact", (): void => {
  const identity: number[] = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0];
  const halfTurn: number[] = [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  const along: IAutoMovieStagedCurve = {
    kind: "attitude", width: 4, times: Float64Array.of(0, 1), coefficients: Float64Array.from(identity),
  };
  for (const start of [1, 1 + Number.EPSILON]) {
    const times: Float64Array = Float64Array.of(start, start + Number.EPSILON, 2);
    const clock: IAutoMovieStagedCurve = {
      kind: "scalar", width: 1, times: Float64Array.of(start, 2), coefficients: Float64Array.of(0, 0, 0, 0),
    };
    const support: IAutoMovieStagedCurve = {
      kind: "attitude", width: 4, times, coefficients: Float64Array.from([...identity, ...halfTurn]),
    };
    const angle: IAutoMovieStagedCurve = {
      kind: "scalar", width: 1, times, coefficients: Float64Array.of(0, 0, 0, 0, 180, 0, 0, 0),
    };
    // A stationary frame follows either a support or a stated half turn about Y.
    for (const written of [
      turnWay(along, support, [], clock, 0, 0.001),
      turnWay(along, null, [{ axis: { x: 0, y: 1, z: 0 }, angle }], clock, 0, 0.001),
    ]) {
      assert.ok(typeof written !== "number");
      assert.deepEqual(written.curve.times, times);
      const data: Float64Array = written.curve.coefficients;
      assert.equal(data[4], 0);
      assert.equal(data[12], 1);
      assert.equal(data[20], 1);
      assert.ok(Math.abs(data[28]!) <= Number.EPSILON);
    }
  }
});
