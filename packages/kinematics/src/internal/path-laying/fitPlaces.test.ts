import assert from "node:assert/strict";
import { test } from "vitest";

import { fitPlaces } from "./fitPlaces";
import { readPart } from "./readPart";

test.each([16, 32])("refining a bend retains each exact reading once among %i intervals", (count) => {
  const knots = Array.from({ length: count + 1 }, (_, i) => i / count);
  for (const scale of [0, 1, -1]) {
    const seen = new Set<number>();
    const exact = (u: number): number => {
      const x = Math.max(0, 2 * u - 1);
      return scale * x * x * x * x;
    };
    const fit = fitPlaces((at) => {
      assert.ok(!seen.has(at));
      seen.add(at);
      return [at, exact(at), 0];
    }, knots, [[1, 0, 0], [1, 8 * scale, 0]], null, 1e-8);
    const { times } = fit.part;
    assert.equal(fit.missed, 0);
    assert.equal(seen.size, 2 * times.length - 1);
    if (scale === 0) assert.equal(times.length, count + 1);
    else assert.ok(times.length > count + 1);
    for (let i = 1; i < times.length; ++i) {
      const u = (times[i - 1]! + times[i]!) / 2;
      const [x, y, z] = readPart(fit.part, 3, u);
      assert.ok(Math.abs(x! - u) <= 1e-8);
      assert.ok(Math.abs(y! - exact(u)) <= 1e-8);
      assert.equal(z, 0);
    }
  }
});
