import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HORSE_TROTS_STAGING } from "../test/HORSE_TROTS_STAGING";
import { acceptStaged } from "../test/acceptStaged";
import { readStaged } from "../test/readStaged";
import { divideShare } from "./divideShare";

test("sharing a start respects opposite limits and a joint with no weight", () => {
  const rig = acceptStaged(readStaged(HORSE_TROTS_STAGING)).bodies[1]!.rig;
  for (const [ranges, weights, value, expected, rates] of [
    [[[0, 1], [0, 2]], [1, 0], 2, [1, 1], [0, 2]],
    [[[3, 10], [-10, -1]], [0.5, 0.5], 0, [3, -3], [0, 2]],
    [[[-10, -3], [1, 10]], [0.5, 0.5], 0, [-3, 3], [0, 2]],
    [[[0, 1], [0, 2]], [1, 0], 4, null, null],
  ] as const) {
    for (const order of [[0, 1], [1, 0]]) {
      const report = AutoMovieGeometryRigReadingOperations.openReport("start");
      const result = divideShare(report, ["value"], {
        ...rig,
        coordinates: ranges.map(([least, most], index) => ({ ...rig.coordinates[index]!, least, most })),
      }, { body: 0, coordinates: Int32Array.from(order), shares: Float64Array.from(order, (i) => weights[i]!) }, value, 2);
      if (expected === null) {
        assert.equal(result, null);
        assert.deepEqual(report.errors.map(({ kind, segments }) => [kind, segments]), [["range", ["value"]]]);
      } else {
        assert.deepEqual(report.errors, []);
        assert.deepEqual(result?.values, order.map((i) => expected[i]));
        assert.deepEqual(result?.rates, order.map((i) => rates![i]!));
      }
    }
  }
});
