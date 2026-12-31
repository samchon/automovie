import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { exactPlanarCentroid } from "./exactPlanarCentroid";
import { planarCentroid } from "./planarCentroid";

describe("planarCentroid", () => {
  test("weights by area, not by corner count, in either winding", () => {
    // An L of three unit cells centred at (0.5, 0.5), (1.5, 0.5), (0.5, 1.5).
    const shape: [number, number][] = [[0, 0], [2, 0], [2, 1], [1, 1], [1, 2], [0, 2]];
    for (const [ring, sign] of [[shape, 1], [[...shape].reverse(), -1]] as const) {
      const [x, y, doubled] = planarCentroid(ring, 0, 1);
      assert.ok(Math.abs(x - 5 / 6) < 1e-15);
      assert.ok(Math.abs(y - 5 / 6) < 1e-15);
      assert.equal(doubled, 6 * sign);
    }
  });

  test("finds the centre of a small ring far from the origin", () => {
    const at = 2 ** 20, size = 2 ** -20;
    const [x, y] = planarCentroid([[0, 0], [3, 0], [0, 3]].map(([a, b]) => [at + size * a!, at + size * b!] as [number, number]), 0, 1);
    assert.deepEqual([x, y], [at + size, at + size]);
  });

  test("reads named coordinates", () => {
    assert.deepEqual(planarCentroid([{ u: 0, v: 0 }, { u: 2, v: 0 }, { u: 2, v: 2 }, { u: 0, v: 2 }], "u", "v"), [1, 1, 8]);
  });

  test("averages the corners of a ring without area and is NaN for none", () => {
    assert.deepEqual(planarCentroid([[0, 0], [3, 0], [6, 0]], 0, 1), [3, 0, 0]);
    assert.deepEqual(planarCentroid([[1, 2]], 0, 1), [1, 2, 0]);
    assert.deepEqual(planarCentroid([[0, 0], [2, 4]], 0, 1), [1, 2, 0]);
    // The corners of a turned line leave a rounded area, not a centroid.
    const [x, y] = planarCentroid([0.1, 0.2, 0.7].map((t) => [0.3 * t, 0.7 * t] as [number, number]), 0, 1);
    assert.ok(Math.abs(x - 0.1) < 1e-15 && Math.abs(y - 0.7 / 3) < 1e-15);
    const none = planarCentroid([] as [number, number][], 0, 1);
    assert.ok(Number.isNaN(none[0]) && Number.isNaN(none[1]));
  });

  test("stays on the fast path within tight error for ordinary rings and triggers exact fallback only at extreme or ambiguous scales", () => {
    let fallbacks: number = 0;
    const obs = { onExactFallback: (): void => { ++fallbacks; } };
    for (const n of [4, 16, 32]) {
      const ring: [number, number][] = Array.from({ length: n }, (_, i: number) => {
        const a: number = (2 * Math.PI * i) / n;
        return [10 + 3 * Math.cos(a), -5 + 2 * Math.sin(a)] as [number, number];
      });
      fallbacks = 0;
      const fast = planarCentroid(ring, 0, 1, obs);
      const exact = exactPlanarCentroid(ring, 0, 1);
      assert.equal(fallbacks, 0);
      assert.ok(Math.abs(fast[0] - exact[0]) <= 16 * Number.EPSILON * 15);
      assert.ok(Math.abs(fast[1] - exact[1]) <= 16 * Number.EPSILON * 10);
    }

    // Extreme scale 2^600 and 2^-400 trigger exact fallback once and return exact centroid.
    for (const s of [2 ** 600, 2 ** -400]) {
      fallbacks = 0;
      const rect: [number, number][] = [[s, s], [3 * s, s], [3 * s, 5 * s], [s, 5 * s]];
      const c = planarCentroid(rect, 0, 1, obs);
      assert.equal(fallbacks, 1);
      assert.equal(c[0], 2 * s);
      assert.equal(c[1], 3 * s);
    }
  });
});
