import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector3Tuple, IAutoMovieContourLoft64 } from "@automovie/interface";

import { planContourSlabs64 } from "./planContourSlabs64";
import type { ITurnedFrame } from "../../test/engine/ITurnedFrame";
import { TURNED_FRAMES } from "../../test/engine/TURNED_FRAMES";
import type {
  IAutoMoviePlanContourSlabs64Props,
} from "../../../geometry/curve/IAutoMoviePlanContourSlabs64Props";
import type {
  IAutoMoviePlanContourSlabs64Ring,
} from "../../../geometry/curve/IAutoMoviePlanContourSlabs64Ring";

// A unit square at the height y of a frame, offset along its x.
const square = (x: number, y: number, frame: ITurnedFrame = TURNED_FRAMES[0]!): IAutoMoviePlanContourSlabs64Ring => ({
  points: ([
    [x, y, 0],
    [x + 1, y, 0],
    [x + 1, y, 1],
    [x, y, 1],
  ] as AutoMovieVector3Tuple[]).map(frame.turn),
  winding: 1,
});
const props = (rings: IAutoMoviePlanContourSlabs64Ring[][], intervals: IAutoMovieContourLoft64.IInterval[]): IAutoMoviePlanContourSlabs64Props => ({
  slices: rings.map((_: unknown, i: number) => ({ y: 10 * i })),
  rings,
  events: [],
  declaredEvents: [],
  intervals,
});
const interval = (beforeMm: number, after: number[]): IAutoMovieContourLoft64.IInterval => ({
  beforeMm, afterMm: beforeMm + 10, groups: [{ before: [0], after, supported: true, reason: null }],
});

describe("planContourSlabs64", () => {
  test("takes the groups of the declared interval and diagnoses the loop that none names", () => {
    for (const frame of TURNED_FRAMES) {
      const rings = [[square(0, 0, frame)], [square(0, 10, frame), square(5, 10, frame)]];
      const [plan, ...others] = planContourSlabs64(props(rings, [interval(0, [1])]));
      assert.equal(others.length, 0);
      assert.equal(plan!.k, 1);
      const [declared, omitted, ...rest] = plan!.groups;
      assert.equal(rest.length, 0);
      assert.deepEqual(declared, { a: [0], b: [1], critical: [] });
      assert.deepEqual([omitted!.a, omitted!.b, omitted!.critical], [[], [0], []]);
      assert.match(omitted!.unsupported!, /omits saved loops/);
    }
  });

  test("plans one slab per adjacent slice pair", () => {
    for (const frame of TURNED_FRAMES) {
      const plans = planContourSlabs64(props(
        [[square(0, 0, frame)], [square(0, 10, frame)], [square(0, 20, frame)]],
        [interval(0, [0]), interval(10, [0])],
      ));
      assert.deepEqual(plans.map((p) => [p.k, p.groups.length]), [[1, 1], [2, 1]]);
    }
  });

  test("matches nothing where no interval is declared", () => {
    const [plan] = planContourSlabs64(props([[square(0, 0)], [square(0, 10)]], []));
    assert.equal(plan!.groups.length, 1);
    assert.match(plan!.groups[0]!.unsupported!, /interval is missing/);
  });
});
