import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { balanceWay } from "./balanceWay";
import { leanWay } from "./leanWay";

test("a push that passes straight down ends where nobody can tell its side", (): void => {
  // Falling at twice the free fall, the push points down, and what is left of it goes over from one side to the other.
  for (const size of [0.4, 9]) {
    const fall: number = 9.81 * size;
    const way: IAutoMovieStagedCurve = {
      kind: "place", width: 3, times: Float64Array.of(0, 1),
      coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, -fall, 0, 0, fall, -fall / 2, fall / 3),
    };
    const pace: IAutoMovieStagedCurve = { kind: "scalar", width: 1, times: Float64Array.of(0, 1), coefficients: Float64Array.of(0, 1, 0, 0) };
    const answer: ReturnType<typeof balanceWay> = balanceWay(way, pace, fall, 0.002);
    assert.ok(typeof answer !== "number");
    assert.ok(answer.loose !== null && Math.abs(answer.loose - 0.5) < 0.01, `loose from ${answer.loose} s`);
    assert.ok(answer.error <= 0.002 && answer.curve.times.length < 1e3, `${answer.curve.times.length} pieces, ${answer.error}`);
  }
});

for (const balance of [false, true])
  test(`an adjacent pair of seconds ends an unresolved ${balance ? "balance" : "lean"}`, (): void => {
    // The midpoint can round to either end. A change of sign of the support
    // or of the horizontal slope leaves a singularity between the two.
    for (const start of [1, 1 + Number.EPSILON]) {
      const end: number = start + Number.EPSILON;
      const coefficients: Float64Array = Float64Array.of(0, 1 / (end - start), 0, 0);
      let reads: number = 0;
      const pace: IAutoMovieStagedCurve = {
        kind: "scalar", width: 1, times: Float64Array.of(start, end),
        get coefficients(): Float64Array {
          assert.ok(++reads < 256, "The unsplittable interval was visited repeatedly.");
          return coefficients;
        },
      };
      const way: IAutoMovieStagedCurve = {
        kind: "place", width: 3, times: Float64Array.of(0, 1),
        coefficients: balance
          ? Float64Array.of(-0.125, 0.75, -1.5, 1, 0, 0, 0, 0, 0, 0, 0, 0)
          : Float64Array.of(0, -1, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0),
      };
      const result: ReturnType<typeof balanceWay | typeof leanWay> = balance ? balanceWay(way, pace, 0, 0.001) : leanWay(way, pace, 10, (): number => 1, 0.1);
      assert.ok(typeof result !== "number");
      assert.deepEqual(result.curve.times, pace.times);
      assert.equal("loose" in result ? result.loose : result.upward, start);
      const held: Float64Array = result.curve.coefficients;
      assert.ok(held.every((value: number, i: number): boolean => value === (balance && i === 12 ? 1 : 0)));
    }
  });
