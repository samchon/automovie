import type { IAutoMovieEnginePerformShotGateContext, IAutoMoviePerformShotFrameJob } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { gatePerformShotFrameOverlaps } from "./gatePerformShotFrameOverlaps";

function check(spans: [number, number | "auto"][]): [unknown, unknown, string][] {
  const items: [unknown, unknown, string][] = [];
  const context = {
    base: "$actions",
    performance: { duration: 10 },
    out: { push: (_: unknown, path: unknown, message: string, value: unknown): void => void items.push([path, value, message]) },
  } as unknown as IAutoMovieEnginePerformShotGateContext;
  const frames = spans.map(([start, duration], index) => ({ index, action: { start, duration } })) as unknown as IAutoMoviePerformShotFrameJob[];
  gatePerformShotFrameOverlaps(context, frames);
  return items;
}

describe("gatePerformShotFrameOverlaps", (): void => {
  test("moves that meet end to start, in any authored order, are valid", (): void => {
    assert.deepEqual(check([[2, 2], [0, 2], [4, "auto"]]), []);
  });

  test("two moves starting together are refused at the later one", (): void => {
    const items = check([[1, 1], [1, 2]]);
    assert.deepEqual(items.map((item) => [item[0], item[1]]), [["$actions[1].start", 1]]);
    assert.match(items[0]![2], /share the same start time/);
  });

  test("a move starting before the previous one ends overlaps it", (): void => {
    const items = check([[0, 3], [2, 1]]);
    assert.deepEqual(items.map((item) => [item[0], item[1]]), [["$actions[1].start", 2]]);
    assert.match(items[0]![2], /runs until 3s/);
  });

  test("an auto move is cut by the next move rather than overlapping it", (): void => {
    assert.deepEqual(check([[0, "auto"], [5, 1]]), []);
  });

  test("a previous end past the shot is clipped to the shot", (): void => {
    assert.deepEqual(check([[8, 5], [10, 1]]), []);
  });
});
