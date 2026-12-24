import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieContourLoft64 } from "@automovie/interface";

import { contourStripOracle as O } from "../../test/engine/contourStripOracle";
import { nearestContourIntervals64 } from "./nearestContourIntervals64";

const loop = (x: number, y: number, winding: 1 | -1 = 1): IAutoMovieContourLoft64.ISectionLoop => ({
  curve: O.curve("square", [[x, y, 0], [x + 1, y, 0], [x + 1, y, 1], [x, y, 1]]),
  winding,
});
const intervals = (
  below: IAutoMovieContourLoft64.ISectionLoop[],
  above: IAutoMovieContourLoft64.ISectionLoop[],
  events: IAutoMovieContourLoft64.IEvent[] = [],
): IAutoMovieContourLoft64.IInterval[] =>
  nearestContourIntervals64({
    sections: [{ coordinateMm: 0, loops: below }, { coordinateMm: 10, loops: above }],
    events,
    samples: 4,
  });

describe("nearestContourIntervals64", () => {
  test("joins the closest loops of one winding first", () => {
    assert.deepEqual(intervals([loop(0, 0), loop(10, 0)], [loop(10.2, 10), loop(0.1, 10)]), [{
      beforeMm: 0,
      afterMm: 10,
      groups: [
        { before: [0], after: [1], supported: true, reason: null },
        { before: [1], after: [0], supported: true, reason: null },
      ],
    }]);
  });

  test("leaves a loop without a partner of its winding unsupported", () => {
    const [{ groups }] = intervals([loop(0, 0)], [loop(0, 10, -1)]) as [IAutoMovieContourLoft64.IInterval];
    assert.deepEqual(groups.map((g) => [g.before, g.after, g.supported]), [[[0], [], false], [[], [0], false]]);
  });

  test("gives an event's loops one group and matches only the others", () => {
    const split: IAutoMovieContourLoft64.IEvent = {
      name: "split", kind: "saddle", coordinateMm: 5, beforeMm: 0, afterMm: 10,
      before: [0], after: [0, 1], regular: true, terminal: null,
    };
    const [{ groups }] = intervals([loop(0, 0), loop(20, 0)], [loop(-2, 10), loop(2, 10), loop(20, 10)], [split]) as [IAutoMovieContourLoft64.IInterval];
    assert.deepEqual(groups, [
      { before: [0], after: [0, 1], supported: true, reason: null },
      { before: [1], after: [2], supported: true, reason: null },
    ]);
  });
});
