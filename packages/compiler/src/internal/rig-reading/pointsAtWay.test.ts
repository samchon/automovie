import type { IAutoMovieRigSiteOnLoose } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { pointsAtWay } from "./pointsAtWay";

/** The rule read point by point: the first point behind the way, and the one before it. */
function scan(ways: readonly number[], held: number, length: number | null): readonly IAutoMovieRigSiteOnLoose.IPoint[] {
  const after: number = ways.findIndex((way) => way > held);
  const next: number = after === -1 ? ways.length : after;
  const end: number | null = ways[next] ?? length;
  if (end === null) return [{ index: next - 1, weight: 1 }];
  const weight: number = (held - ways[next - 1]!) / (end - ways[next - 1]!);
  return [{ index: next - 1, weight: 1 - weight }, { index: next % ways.length, weight }].filter((one) => one.weight > 0);
}

test("a way is carried by its two neighbours, alone by a point on it, and past the end by the seam", (): void => {
  assert.deepEqual(pointsAtWay([0, 1, 3], 1, null), [{ index: 1, weight: 1 }]);
  assert.deepEqual(pointsAtWay([0, 1, 3], 2.5, null), [{ index: 1, weight: 0.25 }, { index: 2, weight: 0.75 }]);
  assert.deepEqual(pointsAtWay([0, 1, 3], 3, null), [{ index: 2, weight: 1 }]);
  assert.deepEqual(pointsAtWay([0, 1, 3], 4, 5), [{ index: 2, weight: 0.5 }, { index: 0, weight: 0.5 }]);
  assert.deepEqual(pointsAtWay([0, 1, 3], 5, 5), [{ index: 0, weight: 1 }]);
  // Of points at one way the last carries it.
  assert.deepEqual(pointsAtWay([0, 1, 1, 3], 1, null), [{ index: 2, weight: 1 }]);
});

test("a way finds its points with the bits of a scan over all of them and reads few", (): void => {
  for (const count of [64, 128, 256]) {
    const steps: readonly number[] = Array.from({ length: count }, (_, i) => i / 7 + (i % 3) / 11);
    const spread: readonly number[] = [0, ...steps.slice(1).sort((a, b) => a - b)];
    let reads: number = 0;
    const ways: readonly number[] = new Proxy(spread, {
      get(target, name, receiver): unknown {
        if (typeof name === "string" && /^\d+$/u.test(name)) ++reads;
        return Reflect.get(target, name, receiver);
      },
    });
    const last: number = spread[count - 1]!;
    // A halving search, and the point on each side.
    const bound: number = Math.log2(count) + 4;
    scan(ways, last, null);
    assert.ok(reads > bound, "the bound must refuse a scan");
    for (const length of [null, last + 0.3])
      for (const held of [...spread, ...spread.map((way) => way + 0.05), last + 0.3]) {
        const expected = scan(spread, held, length);
        reads = 0;
        const points = pointsAtWay(ways, held, length);
        assert.ok(reads <= bound, `${reads} of ${count}`);
        assert.equal(points.length, expected.length);
        points.forEach(({ index, weight }, i) => {
          assert.equal(index, expected[i]!.index);
          assert.ok(Object.is(weight, expected[i]!.weight));
        });
      }
  }
});
