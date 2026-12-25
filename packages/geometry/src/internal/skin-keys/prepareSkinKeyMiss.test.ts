import type { IAutoMovieSkinSurface } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareSkinKeyMiss } from "./prepareSkinKeyMiss";

/** A surface of 4 vertices, of which the correctives reach 1 and 3. */
function surface(
  corrected: readonly number[],
  unit: number,
  vertices: readonly number[],
  shifts: readonly number[],
): IAutoMovieSkinSurface {
  return {
    corrected: Int16Array.from(corrected),
    unit,
    shading: new Int16Array(0),
    vertices: Int32Array.from(vertices),
    shifts: Float64Array.from(shifts),
    shaded: new Int32Array(0),
    turns: new Float32Array(0),
  };
}

describe("prepareSkinKeyMiss", (): void => {
  const miss = prepareSkinKeyMiss(Int32Array.of(1, 3), 4);
  const from: IAutoMovieSkinSurface = surface([0, 0, 0, 4, 0, 0], 0.5, [], []);
  const to: IAutoMovieSkinSurface = surface([4, 0, 0, 0, 0, 0], 1, [3, 0], [0, 2, 0, 0, 0, 8]);

  test("measures the farthest vertex from the line between two surfaces", (): void => {
    // A quarter of the way, vertex 1 lies at x 1, vertex 3 at (1.5, 0.5) and
    // vertex 0 at z 2.
    const on: IAutoMovieSkinSurface = surface(
      [2, 0, 0, 3, 1, 0], 0.5, [0], [0, 0, 2],
    );
    assert.equal(miss(from, to, 0.25, on), 0);
    const off: IAutoMovieSkinSurface = surface(
      [2, 0, 0, 3, 1, 0], 0.5, [0, 3], [0, 0, 2, 3, 0, 4],
    );
    assert.equal(miss(from, to, 0.25, off), 5);
    // The measure keeps nothing of the call before.
    assert.equal(miss(from, to, 0.25, on), 0);
  });

  test("measures each vertex by its own limit", (): void => {
    // Vertex 0 misses by 2 m and vertex 3 by 5 m.
    const off: IAutoMovieSkinSurface = surface([2, 0, 0, 3, 1, 0], 0.5, [3], [3, 0, 4]);
    assert.equal(miss(from, to, 0.25, off), 5);
    for (const [limits, share] of [
      [[1, 1, 1, 1], 5], [[0.5, 1, 1, 2], 4], [[4, 1, 1, 2], 2.5], [[4, 0.125, 0.125, 10], 0.5],
    ] as const) {
      const limited = prepareSkinKeyMiss(Int32Array.of(1, 3), 4, Float64Array.from(limits));
      assert.equal(limited(from, to, 0.25, off), share);
    }
  });

  test("measures a skin without correctives by its contact alone", (): void => {
    const bare = prepareSkinKeyMiss(new Int32Array(0), 4);
    const rest: IAutoMovieSkinSurface = surface([], 0, [], []);
    const pressed: IAutoMovieSkinSurface = surface([], 0, [2], [0, 0, 2]);
    assert.equal(bare(rest, pressed, 0.5, pressed), 1);
    assert.equal(bare(rest, pressed, 0.5, rest), 1);
    assert.equal(bare(rest, rest, 0.5, rest), 0);
  });
});
