import { nclose, ulps } from "@automovie/config";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryLoftAssembly as Loft } from "../../geometry/solid/AutoMovieGeometryLoftAssembly";

test("shared loft samples cross the closing span without rereading controls for repeated pairs", () => {
  const reads: Uint32Array = new Uint32Array(16);
  const axes: readonly [number, number][] = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  const sketch: Loft.ISketch = {
    detail: 1,
    corners: [0, 1, 2, 3],
    turns: axes.map((_, row) => ({ row, points: [0, 1, 3] })),
    rows: axes.map(([x, z], row) => {
      const points: AutoMovieVector3Tuple[] = [
        [4 * x, 0, 4 * z], [4 * x, 1, 4 * z], [2 * x, 1, 2 * z], [2 * x, 0, 2 * z],
      ];
      return points.map((point, column) => new Proxy(point, {
        get(target, key): unknown {
          if (key === "0" || key === "1" || key === "2") ++reads[4 * row + column]!;
          return Reflect.get(target, key);
        },
      }));
    }),
  };
  assert.equal(Loft.sample(sketch, new Float64Array()).length, 0);
  assert.throws(() => Loft.sample(sketch, Float64Array.of(0, 0, 1)), {
    name: "RangeError", message: "A loft chart needs a station and a turn.",
  });
  assert.ok(reads.every((n) => n === 0));

  // The perimeter is six. At turn 1/3 the radius is three, halfway between
  // a straight rail and the smooth one. Halfway through a quarter the straight
  // coordinate is 1/2 and the periodic cubic (3t - t³) / 2 gives 11/16.
  const pairs: number[] = [3.5, 1 / 3, 0.5, 0.75, 3.5, 0.5, 0.5, 1 / 3];
  const mixed: number = 3 * (1 / 2 + 11 / 16) / 2;
  const expected: number[] = [mixed, 1, -mixed, 5 / 4, 0, 5 / 4, 11 / 8, 1, -11 / 8, mixed, 1, mixed];
  const once: Float64Array = Loft.sample(sketch, Float64Array.from(pairs));
  assert.equal(once.length, expected.length);
  expected.forEach((value, i) => assert.ok(nclose(once[i]!, value, ulps(4, 16)), `coordinate ${i}`));
  const budget: Uint32Array = reads.slice();
  assert.ok(budget.every((n) => n > 0));
  for (const copies of [2, 4]) {
    reads.fill(0);
    const charts: Float64Array = Float64Array.from(Array.from({ length: copies }, () => pairs).flat());
    const result: Float64Array = Loft.sample(sketch, charts);
    assert.equal(result.length, copies * once.length);
    for (let i: number = 0; i < result.length; i += once.length)
      assert.deepEqual(result.subarray(i, i + once.length), once);
    reads.forEach((n, i) => assert.ok(n > 0 && n <= budget[i]!, `control ${i} read ${n} times`));
  }
  assert.throws(() => Loft.sample(sketch, Float64Array.of(3.5, 1 / 3, 3.5, 1 + Number.EPSILON)), {
    name: "RangeError", message: "The station or turn lies outside the loft.",
  });
});
