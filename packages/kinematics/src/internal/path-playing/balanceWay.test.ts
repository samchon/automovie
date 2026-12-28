import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { balanceWay } from "./balanceWay";
import { curveBounds } from "./curveBounds";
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

test("C56: curveBounds skips unrequested derivative orders", (): void => {
  const raw: Float64Array = Float64Array.of(
    1, 2, -0.5, 0.25,
    0, -1, 0.75, -0.1,
    2, 0.5, 1.5, -0.3,
  );
  const countReads = (orders?: readonly (0 | 1 | 2 | 3)[]): { readonly reads: number; readonly bounds: ReturnType<typeof curveBounds> } => {
    let reads: number = 0;
    const coefficients = new Proxy(raw, {
      get(target, prop, receiver) {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++reads;
        return Reflect.get(target, prop, receiver);
      },
    });
    const curve: IAutoMovieStagedCurve = {
      kind: "place", width: 3, times: Float64Array.of(0, 1), coefficients,
    };
    const bounds = orders === undefined
      ? curveBounds(curve, 0, [0, 1, 2], 0, 1)
      : curveBounds(curve, 0, [0, 1, 2], 0, 1, orders);
    return { reads, bounds };
  };
  const all = countReads();
  const only1 = countReads([1]);
  const derivs = countReads([1, 2, 3]);
  assert.equal(only1.bounds[1], all.bounds[1]);
  assert.equal(only1.bounds[0], 0);
  assert.equal(only1.bounds[2], 0);
  assert.equal(derivs.bounds[1], all.bounds[1]);
  assert.equal(derivs.bounds[2], all.bounds[2]);
  assert.equal(derivs.bounds[3], all.bounds[3]);
  assert.equal(derivs.bounds[0], 0);
  // Skipping unrequested orders strictly cuts coefficient reads; requesting more orders raises the count (positive control).
  assert.ok(only1.reads < derivs.reads && derivs.reads < all.reads, `${only1.reads} < ${derivs.reads} < ${all.reads}`);
});

test("C57: balanceWay and leanWay reuse endpoint reads across subdivisions", (): void => {
  const pace: IAutoMovieStagedCurve = {
    kind: "scalar", width: 1, times: Float64Array.of(0, 1), coefficients: Float64Array.of(0, 1, 0, 0),
  };
  const wayCoeffs: Float64Array = Float64Array.of(
    0, 2, 0, -1,
    0, 0, 0, 0,
    0, 0, 1.5, -0.5,
  );
  const measure = (mode: "balance" | "lean", tolerance: number): { readonly pieces: number; readonly reads: number } => {
    let reads: number = 0;
    const way: IAutoMovieStagedCurve = {
      kind: "place", width: 3, times: Float64Array.of(0, 1),
      get coefficients(): Float64Array {
        ++reads;
        return wayCoeffs;
      },
    };
    const result = mode === "balance"
      ? balanceWay(way, pace, 9.81, tolerance)
      : leanWay(way, pace, 9.81, (): number => 1, tolerance);
    assert.ok(typeof result !== "number");
    return { pieces: result.curve.times.length - 1, reads };
  };
  // Positive control: tighter tolerance requires more pieces and more reads.
  const coarseBalance = measure("balance", 0.05);
  const fineBalance = measure("balance", 0.001);
  assert.ok(fineBalance.pieces > coarseBalance.pieces && fineBalance.reads > coarseBalance.reads);
  const coarseLean = measure("lean", 5);
  const fineLean = measure("lean", 0.1);
  assert.ok(fineLean.pieces > coarseLean.pieces && fineLean.reads > coarseLean.reads);
});
