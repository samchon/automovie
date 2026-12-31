import assert from "node:assert/strict";
import { test } from "vitest";

import type { IExactCurve } from "./IExactCurve";
import { fitExact } from "./fitExact";
import { readPart } from "./readPart";

/** The curve `(u, scale * max(0, 2u - 1)^4, 0)`, whose fourth derivative jumps at one half. */
function bend(scale: number, seen: Set<string>): IExactCurve {
  const risen = (u: number): number => Math.max(0, 2 * u - 1);
  return {
    read: (at, toward) => {
      const key: string = `${at}${toward > at ? ">" : "<"}`;
      assert.ok(!seen.has(key), key);
      seen.add(key);
      const x: number = risen(at);
      return { value: [at, scale * x * x * x * x, 0], rate: [1, 8 * scale * x * x * x, 0] };
    },
    bounds: (from, to) => {
      const [x, h]: readonly [number, number] = [risen(to), to - from];
      const size: number = Math.abs(scale);
      return [
        to + size * x * x * x * x,
        h + 8 * size * x * x * x * h,
        48 * size * x * x * h * h,
        192 * size * x * h * h * h,
        x === 0 ? 0 : 384 * size * h * h * h * h,
      ];
    },
  };
}

test.each([16, 32])("refining a bend retains each exact reading once among %i intervals", (count) => {
  const knots = Array.from({ length: count + 1 }, (_, i) => i / count);
  for (const scale of [0, 1, -1]) {
    const seen = new Set<string>();
    const fit = fitExact(bend(scale, seen), knots, { rests: [false, false], bend: null }, undefined, 1e-8);
    const { times } = fit.part;
    assert.ok(fit.missed <= 1e-8);
    assert.equal(fit.divisible, true);
    // Each interval reads the curve once at both of its ends.
    assert.equal(seen.size, 2 * (times.length - 1));
    if (scale === 0) assert.equal(times.length, count + 1);
    else assert.ok(times.length > count + 1);
    for (let i = 1; i < times.length; ++i)
      for (const share of [1 / 8, 1 / 3, 1 / 2, 7 / 8]) {
        const u = times[i - 1]! + share * (times[i]! - times[i - 1]!);
        const [x, y, z] = readPart(fit.part, 3, u);
        const risen = Math.max(0, 2 * u - 1);
        const miss = Math.hypot(x! - u, y! - scale * risen * risen * risen * risen);
        // The numbers are at most 1, so their rounding stays below 1e-14.
        assert.ok(miss <= fit.missed + 1e-14, `${miss} above ${fit.missed}`);
        assert.equal(z, 0);
      }
  }
});
