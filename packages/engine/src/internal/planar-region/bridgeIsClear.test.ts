import type { IAutoMovieProfilePoint } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { bridgeIsClear } from "./bridgeIsClear";

/** A 10 m square, counter-clockwise, around a clockwise 2 m hole at (4..6, 4..6). */
const points: IAutoMovieProfilePoint[] = [
  { x: 0, y: 0 },
  { x: 10, y: 0 },
  { x: 10, y: 10 },
  { x: 0, y: 10 },
  { x: 4, y: 4 },
  { x: 4, y: 6 },
  { x: 6, y: 6 },
  { x: 6, y: 4 },
];
const loops: number[][] = [
  [0, 1, 2, 3],
  [4, 5, 6, 7],
];
const shapes: IAutoMovieProfilePoint[][] = loops.map((loop: number[]) => loop.map((i: number) => points[i]!));

describe("bridgeIsClear", () => {
  test("accepts a bridge from an outer corner to the facing hole corner", () => {
    assert.equal(bridgeIsClear(points, shapes, loops[0]!, loops, new Set([1]), 1, 0, 0), true);
  });

  test("rejects a bridge that crosses the hole", () => {
    // From (0, 0) to the far hole corner (6, 6) passes through the hole.
    assert.equal(bridgeIsClear(points, shapes, loops[0]!, loops, new Set([1]), 1, 0, 2), false);
  });
});
