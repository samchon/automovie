import assert from "node:assert/strict";
import { nclose, ulps } from "@automovie/config";
import { describe, test } from "vitest";

import { readLowerSide } from "./readLowerSide";

describe("readLowerSide", () => {
  test("reads each lattice point under a body once, at its lowest face", () => {
    // Two layers of one square from (0, 0) to (2, 2), wound both ways.
    const layer = (y: number): number[] => [0, y, 0, 2, y, 0, 2, y, 2, 0, y, 2];
    const lower = readLowerSide({ positions: [...layer(5), ...layer(1)], indices: [0, 1, 2, 0, 2, 3, 6, 5, 4, 7, 6, 4] }, 1);
    assert.deepEqual([...lower.keys()].sort(), [0, 1, 2]);
    for (const row of lower.values()) {
      assert.deepEqual([...row.keys()].sort(), [0, 1, 2]);
      assert.ok([...row.values()].every((height: number): boolean => height === 1));
    }
  });

  test("reads the height of a sloping face at the point itself", () => {
    // y = 1 + 2 x - 3 z.
    const plane = (x: number, z: number): number[] => [x, 1 + 2 * x - 3 * z, z];
    const lower = readLowerSide({ positions: [...plane(-1, -1), ...plane(4, 0), ...plane(0, 5)], indices: [0, 1, 2] }, 0.5);
    let count: number = 0;
    for (const [x, row] of lower)
      for (const [z, height] of row) {
        ++count;
        assert.ok(nclose(height, 1 + x - 1.5 * z, ulps(20, 8)), `${height} at ${x}, ${z}`);
      }
    assert.ok(count > 0);
  });

  test("reads nothing under an upright face or between two lattice points", () => {
    assert.equal(readLowerSide({ positions: [0, 0, 0, 2, 0, 0, 2, 3, 0], indices: [0, 1, 2] }, 1).size, 0);
    assert.equal(readLowerSide({ positions: [0.1, 0, 0.1, 0.9, 0, 0.1, 0.1, 0, 0.9], indices: [0, 1, 2] }, 1).size, 0);
  });
});
