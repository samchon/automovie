import type { IAutoMovieContourLoft64, IAutoMoviePlanContourSlabs64Props } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { admitContourIntervals64 } from "./admitContourIntervals64";

type Interval = IAutoMovieContourLoft64.IInterval;

// The function reads only slice heights, ring counts, intervals and event
// brackets; three slices at 0, 10 and 20 mm carry 1, 2 and 1 loops.
function props(
  intervals: Interval[] | undefined,
  declaredEvents: { beforeMm: number; afterMm: number }[] = [],
): IAutoMoviePlanContourSlabs64Props {
  return {
    slices: [{ y: 0 }, { y: 10 }, { y: 20 }],
    rings: [[{}], [{}, {}], [{}]],
    intervals,
    declaredEvents,
  } as unknown as IAutoMoviePlanContourSlabs64Props;
}
const MISSING = "Explicit contour interval is missing; no continuation is inferred";

describe("admitContourIntervals64", () => {
  test("returns nothing without explicit intervals", () => {
    assert.equal(admitContourIntervals64(props(undefined)), undefined);
  });
  test("keeps a declared group and marks an undeclared pair unprocessed", () => {
    const result = admitContourIntervals64(
      props([{ beforeMm: 0, afterMm: 10, groups: [{ before: [0], after: [0, 1], supported: true, reason: null }] }]),
    )!;
    assert.deepStrictEqual(result.get(1), {
      beforeMm: 0,
      afterMm: 10,
      groups: [{ before: [0], after: [0, 1], supported: true, reason: null }],
    });
    assert.deepStrictEqual(result.get(2), {
      beforeMm: 10,
      afterMm: 20,
      groups: [{ before: [0, 1], after: [0], supported: false, reason: MISSING }],
    });
  });
  test("refuses every group sharing a local loop", () => {
    const groups = admitContourIntervals64(
      props([
        {
          beforeMm: 0,
          afterMm: 10,
          groups: [
            { before: [0], after: [0], supported: true, reason: null },
            { before: [0], after: [1], supported: true, reason: null },
          ],
        },
      ]),
    )!.get(1)!.groups;
    const conflict = "Explicit contour local loop 0:0 belongs to conflicting groups";
    assert.deepStrictEqual(groups, [
      { before: [0], after: [0], supported: false, reason: conflict },
      { before: [0], after: [1], supported: false, reason: conflict },
    ]);
  });
  test("drops an invalid loop and reports the omitted saved loop", () => {
    const groups = admitContourIntervals64(
      props([{ beforeMm: 0, afterMm: 10, groups: [{ before: [5], after: [0, 1], supported: true, reason: null }] }]),
    )!.get(1)!.groups;
    assert.deepStrictEqual(groups, [
      {
        before: [],
        after: [0, 1],
        supported: false,
        reason: "Explicit contour group 0 has an invalid local loop at side 0 slot 0",
      },
      {
        before: [0],
        after: [],
        supported: false,
        reason: "Explicit contour incidence omits saved loops; no continuation is inferred",
      },
    ]);
  });
  test("requires a reason for an unsupported group", () => {
    const groups = admitContourIntervals64(
      props([{ beforeMm: 0, afterMm: 10, groups: [{ before: [0], after: [0, 1], supported: false, reason: " " }] }]),
    )!.get(1)!.groups;
    assert.equal(groups[0]!.reason, "Explicit contour group 0 needs a support declaration and reason");
  });
  test("marks a repeated interval unprocessed", () => {
    const interval: Interval = { beforeMm: 0, afterMm: 10, groups: [{ before: [0], after: [0, 1], supported: true, reason: null }] };
    const result = admitContourIntervals64(props([interval, interval]))!;
    assert.deepStrictEqual(result.get(1)!.groups, [
      {
        before: [0],
        after: [0, 1],
        supported: false,
        reason: "Explicit contour interval is declared more than once",
      },
    ]);
  });
  test("refuses intervals and events that skip a saved slice", () => {
    assert.throws(
      () => admitContourIntervals64(props([{ beforeMm: 0, afterMm: 20, groups: [] }])),
      /adjacent saved pair/,
    );
    assert.throws(
      () => admitContourIntervals64(props([], [{ beforeMm: 0, afterMm: 20 }])),
      /adjacent saved brackets/,
    );
  });
});
