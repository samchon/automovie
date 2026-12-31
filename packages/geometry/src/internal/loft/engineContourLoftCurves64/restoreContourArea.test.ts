import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IAutoMovieContourLoftCurves64 } from "../../../geometry/curve/IAutoMovieContourLoftCurves64";
import { restoreContourArea } from "./restoreContourArea";

test("visits the straight prefix once when only the last span leaves its line", () => {
  for (const count of [32, 64]) {
    const leaves: IAutoMovieContourLoftCurves64.ILeaf[] = Array.from(
      { length: count },
      (_, i) => ({
        start: i, end: i + 1, depth: 0,
        net: [0, 1, 2, 3].map((k): AutoMovieVector3Tuple => [3 * i + k, 0, 0]),
      }),
    );
    // On the way back y = 3t(1-t)(1-2t). The midpoint is still on the line.
    leaves.push({
      start: count, end: count + 1, depth: 0,
      net: [[3 * count, 0, 0], [2 * count, 1, 0], [count, -1, 0], [0, 0, 0]],
    });
    let reads: number = 0;
    const watched = new Proxy(leaves, {
      get(target, key, receiver) {
        if (typeof key === "string" && /^\d+$/.test(key) && Number(key) < count) ++reads;
        return Reflect.get(target, key, receiver);
      },
    });
    assert.equal(restoreContourArea(watched, 2, count + 3), true);
    assert.equal(leaves.length, count + 3);
    assert.deepEqual(leaves[count + 1]!.net![0], [(9 * count) / 4, 9 / 32, 0]);
    // One visit per straight leaf and one to establish the line. A separate scan
    // of the starts before either split would visit the prefix at least twice.
    assert.ok(reads <= count + 1, `${reads} reads for ${count} straight leaves`);
  }
});
