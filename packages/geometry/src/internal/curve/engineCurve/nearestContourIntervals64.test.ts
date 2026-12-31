import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieContourLoft64 } from "@automovie/interface";

import { contourStripOracle } from "../../test/engine/contourStripOracle";
import { nearestContourIntervals64 } from "./nearestContourIntervals64";

const loop = (x: number, y: number, winding: 1 | -1 = 1): IAutoMovieContourLoft64.ISectionLoop => ({
  curve: contourStripOracle.curve("square", [[x, y, 0], [x + 1, y, 0], [x + 1, y, 1], [x, y, 1]]),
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

  test("joins the first of two mirrored loops, whichever side rounding favours", () => {
    for (const x of [0, 1 / 3, 1e6 / 7])
      for (const aside of [0.1, 1 / 3, 0.7, 3.3])
        for (const sides of [[-1, 1], [1, -1]] as const) {
          const [{ groups }] = intervals([loop(x, 0)], sides.map((side) => loop(x + side * aside, 10))) as [IAutoMovieContourLoft64.IInterval];
          assert.deepEqual(groups.map((g) => [g.before, g.after, g.supported]), [[[0], [0], true], [[], [1], false]], `${x} ${aside}`);
        }
  });

  test("makes the same choice at sizes whose squares leave binary64", () => {
    for (const size of [1e-200, 1e-160, 1, 1e160, 1e200]) {
      const square = (x: number, y: number): IAutoMovieContourLoft64.ISectionLoop => ({
        curve: contourStripOracle.curve("square", [[x * size, y, 0], [(x + 1) * size, y, 0], [(x + 1) * size, y, size], [x * size, y, size]]),
        winding: 1,
      });
      const [{ groups }] = nearestContourIntervals64({
        sections: [
          { coordinateMm: 0, loops: [square(0, 0), square(10, 0)] },
          { coordinateMm: size, loops: [square(10.2, size), square(0.1, size)] },
        ],
        events: [],
        samples: 4,
      }) as [IAutoMovieContourLoft64.IInterval];
      assert.deepEqual(groups.map((g) => [g.before, g.after]), [[[0], [1]], [[1], [0]]], `size ${size}`);
    }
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

  test("buckets events by section pair instead of rescanning all events per interval (NM69)", () => {
    // Twice the slabs and events may read twice the events and no more.
    for (const count of [30, 60]) {
      const sections: IAutoMovieContourLoft64.ISection[] = Array.from(
        { length: count + 1 },
        (_: unknown, i: number) => ({
          coordinateMm: i * 10,
          loops: [loop(0, i * 10)],
        }),
      );
      const rawEvents: IAutoMovieContourLoft64.IEvent[] = Array.from(
        { length: count },
        (_: unknown, i: number) => ({
          name: `e${i}`,
          kind: "saddle",
          coordinateMm: i * 10 + 5,
          beforeMm: i * 10,
          afterMm: (i + 1) * 10,
          before: [0],
          after: [0],
          regular: true,
          terminal: null,
        }),
      );
      let eventReads: number = 0;
      const events = new Proxy(rawEvents, {
        get(target, prop, receiver) {
          if (typeof prop === "string" && /^\d+$/.test(prop)) eventReads += 1;
          return Reflect.get(target, prop, receiver);
        },
      });
      const out = nearestContourIntervals64({ sections, events, samples: 2 });
      assert.equal(out.length, count);
      assert.ok(
        eventReads <= 2 * count,
        `expected <= ${2 * count} event reads (O(E) bucketing), got ${eventReads}`,
      );
    }
  });
});
