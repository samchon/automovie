import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IRoundWall } from "./IRoundWall";
import { roundRadiiAt } from "./roundRadiiAt";

describe("roundRadiiAt", (): void => {
  test("clamps ends, interpolates interior heights, and picks the first row among duplicate heights", (): void => {
    const rows: readonly IRoundWall.IRow[] = [
      { y: 0, x: 1, z: 2 },
      { y: 2, x: 3, z: 4 },
      { y: 2, x: 9, z: 10 },
      { y: 4, x: 5, z: 6 },
    ];
    assert.deepEqual(roundRadiiAt(rows, -1), { x: 1, z: 2 });
    assert.deepEqual(roundRadiiAt(rows, 0), { x: 1, z: 2 });
    assert.deepEqual(roundRadiiAt(rows, 1), { x: 2, z: 3 });
    assert.deepEqual(roundRadiiAt(rows, 2), { x: 3, z: 4 });
    assert.deepEqual(roundRadiiAt(rows, 3), { x: 7, z: 8 });
    assert.deepEqual(roundRadiiAt(rows, 5), { x: 5, z: 6 });
  });

  test("locates height in logarithmic row reads rather than scanning linearly", (): void => {
    const probe = (count: number): number => {
      let reads: number = 0;
      const rows: IRoundWall.IRow[] = Array.from({ length: count }, (_, i: number): IRoundWall.IRow => {
        const value: number = i;
        return {
          get y(): number {
            ++reads;
            return value;
          },
          x: i + 1,
          z: i + 2,
        };
      });
      const got = roundRadiiAt(rows, count - 1.5);
      assert.equal(got.x, count - 0.5);
      return reads;
    };
    const small: number = probe(16);
    const large: number = probe(1024);
    assert.ok(small > 0 && large <= 24, `expected O(log N) reads, got small=${small}, large=${large}`);
  });
});
