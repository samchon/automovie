import assert from "node:assert/strict";
import { test } from "vitest";

import { drawMiss } from "./drawMiss";

const occurrence = (index: number) => ({
  performer: "server", action: "serve", occurrence: { root: "serve", path: ["stroke"], iterations: [index] },
});

test("the same occurrence misses by the same way and another one does not", () => {
  const first = drawMiss("seed", occurrence(0), "aim", 0.1, 0.3);
  assert.deepEqual(drawMiss("seed", occurrence(0), "aim", 0.1, 0.3), first);
  assert.notDeepEqual(drawMiss("seed", occurrence(1), "aim", 0.1, 0.3), first);
  assert.notDeepEqual(drawMiss("seed", occurrence(0), "elevation", 0.1, 0.3), first);
  assert.deepEqual(drawMiss("seed", occurrence(0), "aim", 0, 0.3), [0, 0]);
  assert.deepEqual(drawMiss("seed", occurrence(0), "aim", 0.1, 0), [0, 0]);
});

test("misses follow the cut Rayleigh law", () => {
  const deviation: number = 0.1;
  const bound: number = 0.15;
  const count: number = 4000;
  const cut = (r: number): number => 1 - Math.exp(-(r * r) / (2 * deviation * deviation));
  const middle: number = deviation * Math.sqrt(-2 * Math.log(1 - cut(bound) / 2));
  let nearer: number = 0;
  let right: number = 0;
  for (let i: number = 0; i < count; ++i) {
    const [x, y] = drawMiss("seed", occurrence(i), "aim", deviation, bound);
    assert.ok(Math.hypot(x, y) <= bound * (1 + 1e-12));
    if (Math.hypot(x, y) < middle) ++nearer;
    if (x > 0) ++right;
  }
  // Half of the draws lie within the median. Four standard errors of a fair coin.
  const error: number = 4 * Math.sqrt(count) / 2;
  assert.ok(Math.abs(nearer - count / 2) < error);
  assert.ok(Math.abs(right - count / 2) < error);
});
