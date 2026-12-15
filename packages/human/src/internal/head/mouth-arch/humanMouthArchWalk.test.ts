import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanMouthArchStep } from "./IHumanMouthArchStep";
import { humanMouthArchWalk } from "./humanMouthArchWalk";

test("walks repeated contacts and extended contacts in one pass", () => {
  const lengths: number[] = [0, 0.003, 0.003, 5, 19.99, 21, 29];
  for (const inset of [0, 2]) {
    let reads: number = 0;
    let widths: number = 0;
    const points: IHumanMouthArchStep[] = humanMouthArchWalk(
      {
        get width(): number {
          ++widths;
          return 40;
        },
        get depth(): number {
          reads++;
          return 0;
        },
      },
      lengths,
      inset,
    );
    assert.equal(points.length, lengths.length);
    for (const [i, point] of points.entries()) {
      assert.ok(Math.abs(point.lateral - lengths[i]!) < 1e-13);
      assert.equal(point.depth, -inset || 0);
      assert.deepEqual(point.along, [1, 0]);
      assert.equal(point.out[1], 1);
    }
    points[1]!.along[0] = 0;
    assert.equal(points[2]!.along[0], 1);
    assert.equal(reads, 1);
    assert.equal(widths, 1);
  }
});
