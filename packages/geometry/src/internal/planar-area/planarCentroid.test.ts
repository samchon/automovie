import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { planarCentroid } from "./planarCentroid";

describe("planarCentroid", () => {
  test("weights by area, not by corner count, in either winding", () => {
    // An L of three unit cells centred at (0.5, 0.5), (1.5, 0.5), (0.5, 1.5).
    const shape: [number, number][] = [[0, 0], [2, 0], [2, 1], [1, 1], [1, 2], [0, 2]];
    for (const [ring, sign] of [[shape, 1], [[...shape].reverse(), -1]] as const) {
      const [x, y, doubled] = planarCentroid(ring, 0, 1, 0);
      assert.ok(Math.abs(x - 5 / 6) < 1e-15);
      assert.ok(Math.abs(y - 5 / 6) < 1e-15);
      assert.equal(doubled, 6 * sign);
    }
  });

  test("reads named coordinates", () => {
    assert.deepEqual(planarCentroid([{ u: 0, v: 0 }, { u: 2, v: 0 }, { u: 2, v: 2 }, { u: 0, v: 2 }], "u", "v", 0), [1, 1, 8]);
  });

  test("averages the corners at or below the flat area and is NaN for none", () => {
    assert.deepEqual(planarCentroid([[0, 0], [3, 0], [6, 0]], 0, 1, 1e-12), [3, 0, 0]);
    assert.deepEqual(planarCentroid([[1, 2]], 0, 1, 0), [1, 2, 0]);
    assert.deepEqual(planarCentroid([[0, 0], [2, 4]], 0, 1, 0), [1, 2, 0]);
    // A right triangle of doubled area 9 averages to (1, 1) either way.
    assert.deepEqual(planarCentroid([[0, 0], [3, 0], [0, 3]], 0, 1, 9), [1, 1, 9]);
    const none = planarCentroid([] as [number, number][], 0, 1, 0);
    assert.ok(Number.isNaN(none[0]) && Number.isNaN(none[1]));
  });
});
