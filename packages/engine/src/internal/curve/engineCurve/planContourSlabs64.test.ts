import type { AutoMovieVector3Tuple, IAutoMovieContourLoft64, IAutoMoviePlanContourSlabs64Props, IAutoMoviePlanContourSlabs64Ring, IAutoMoviePreparedContourEvent64 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { admitContourIntervals64 } from "./admitContourIntervals64";
import { explicitContourGroups64 } from "./explicitContourGroups64";
import { planContourSlabs64 } from "./planContourSlabs64";

// A unit square in the plane y, offset along x.
const square = (x: number, y: number, winding: number = 1, unsupported?: string): IAutoMoviePlanContourSlabs64Ring => ({
  points: ([
    [x, y, 0],
    [x + 1, y, 0],
    [x + 1, y, 1],
    [x, y, 1],
  ] as AutoMovieVector3Tuple[]),
  winding,
  ...(unsupported === undefined ? {} : { unsupported }),
});
const props = (rings: IAutoMoviePlanContourSlabs64Ring[][], extra: Partial<IAutoMoviePlanContourSlabs64Props> = {}): IAutoMoviePlanContourSlabs64Props => ({
  slices: rings.map((_: unknown, i: number) => ({ y: 10 * i })),
  rings,
  events: [],
  declaredEvents: [],
  ...extra,
});
const event = (extra: Partial<IAutoMoviePreparedContourEvent64>): IAutoMoviePreparedContourEvent64 =>
  ({ y: 5, y0: 0, y1: 10, below: [{ loop: 0, winding: 1 }], above: [{ loop: 0, winding: 1 }], ...extra }) as IAutoMoviePreparedContourEvent64;

describe("planContourSlabs64", () => {
  test("pairs each ring with its nearest unused ring of the same winding", () => {
    const plans = planContourSlabs64(props([[square(0, 0), square(10, 0)], [square(10.2, 10), square(0.1, 10)]]));
    assert.deepEqual(plans, [
      {
        k: 1,
        groups: [
          { a: [0], b: [1], critical: [] },
          { a: [1], b: [0], critical: [] },
        ],
      },
    ]);
  });

  test("leaves rings of opposite winding or unsupported curves unpaired", () => {
    assert.deepEqual(planContourSlabs64(props([[square(0, 0, 1)], [square(0, 10, -1)]]))[0]!.groups, [
      { a: [0], b: [], critical: [] },
      { a: [], b: [0], critical: [] },
    ]);
    assert.deepEqual(planContourSlabs64(props([[square(0, 0, 1, "open")], [square(0, 10)]]))[0]!.groups, [
      { a: [0], b: [], critical: [] },
      { a: [], b: [0], critical: [] },
    ]);
  });

  test("plans one slab per adjacent slice pair", () => {
    const plans = planContourSlabs64(props([[square(0, 0)], [square(0, 10)], [square(0, 20)]]));
    assert.deepEqual(plans.map((p) => [p.k, p.groups.length]), [[1, 1], [2, 1]]);
  });

  test("joins a regular critical event's traced incidents into one group", () => {
    const critical: IAutoMoviePreparedContourEvent64 = event({});
    const plans = planContourSlabs64(props([[square(0, 0)], [square(0, 10)]], { events: [critical] }));
    assert.deepEqual(plans[0]!.groups, [{ a: [0], b: [0], critical: [critical] }]);
  });

  test("marks the group of an unsupported event at its saved brackets", () => {
    const critical: IAutoMoviePreparedContourEvent64 = event({ unsupported: "untraced saddle" });
    const plans = planContourSlabs64(props([[square(0, 0)], [square(0, 10)]], { events: [critical] }));
    assert.deepEqual(plans[0]!.groups, [{ a: [0], b: [0], critical: [critical], unsupported: "untraced saddle" }]);
  });

  test("keeps an unsupported event without incidents as its own unsupported group", () => {
    const critical: IAutoMoviePreparedContourEvent64 = event({ unsupported: "lost", below: [], above: [] });
    const plans = planContourSlabs64(props([[square(0, 0)], [square(0, 10)]], { events: [critical] }));
    assert.deepEqual(plans[0]!.groups, [
      { a: [0], b: [0], critical: [] },
      { a: [], b: [], critical: [critical], unsupported: "lost" },
    ]);
  });

  test("takes explicit interval groups instead of the nearest policy", () => {
    const intervals: IAutoMovieContourLoft64.IInterval[] = [{ beforeMm: 0, afterMm: 10, groups: [{ before: [0], after: [1], supported: true, reason: null }] }];
    const rings = [[square(0, 0)], [square(0, 10), square(5, 10)]];
    const explicit = props(rings, { intervals });
    const expected = explicitContourGroups64(admitContourIntervals64(explicit)!.get(1)!, rings[0]!, rings[1]!, [], []);
    assert.deepEqual(planContourSlabs64(explicit), [{ k: 1, groups: expected }]);
  });
});
