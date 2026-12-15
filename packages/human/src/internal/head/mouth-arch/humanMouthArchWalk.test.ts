import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanMouthArchStep } from "./IHumanMouthArchStep";
import { humanMouthArchWalk } from "./humanMouthArchWalk";

test("walks repeated contacts and extended contacts in one pass", () => {
  const lengths: number[] = [0, 0.003, 0.003, 5, 19.99, 21, 29];
  for (const inset of [0, 2]) {
    let reads: number = 0;
    const points: IHumanMouthArchStep[] = humanMouthArchWalk(
      {
        width: 40,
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
    // Inset points need both tangent samples on each chord. The centreline
    // needs them only at requested contacts.
    assert.ok(reads <= (inset === 0 ? 2001 + 3 * lengths.length : 3 * 2001));
  }
});
