import type {
  IAutoMovieResolvedDuration,
  IAutoMovieResolvedMoment,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsMomentTimes } from "../../services/AutoMovieKinematicsMomentTimes";
import { acceptStaged } from "../test/acceptStaged";
import { missStaged } from "../test/missStaged";

const moment = (second: number | null = null): IAutoMovieResolvedMoment => ({
  statement: null,
  side: "at",
  second,
  between: null,
  shift: 0,
});

const bound = (
  from: number,
  to: number,
  least: number,
  most: number,
  prefers: number | null = null,
): IAutoMovieResolvedDuration => ({
  from,
  to,
  least,
  most,
  prefers,
  statement: { path: [`${from}-${to}`], passes: [] },
  limit: null,
});

const limited = (
  from: number,
  to: number,
  least: number,
  prefers: number | null = null,
): IAutoMovieResolvedDuration => ({
  from,
  to,
  least,
  most: Infinity,
  prefers,
  statement: null,
  limit: {
    type: "limit",
    body: "a",
    part: "leftFoot.flexion",
    field: "acceleration",
    limit: { value: 10800, unit: "deg/s2" },
  },
});

const near = (actual: number, expected: number, label: string): void => {
  assert.ok(
    Math.abs(actual - expected) < 1e-3,
    `${label}: expected ${expected}, got ${actual}`,
  );
};

describe("loosenRows priority for yielded limits and round-found bounds", (): void => {
  test("a contradicting rig-limit or found bound does not crush author-declared beats", (): void => {
    // 0=begin, 1=end, 2=still(0.2), 3=low(0.5), 4=takeoff(0.75), 5=stood(1.91)
    const moments: readonly IAutoMovieResolvedMoment[] = [
      moment(0),
      moment(2.1),
      moment(),
      moment(),
      moment(),
      moment(),
    ];
    const declared: readonly IAutoMovieResolvedDuration[] = [
      bound(0, 2, 0, Infinity, 0.2),
      bound(2, 3, 0.001, Infinity, 0.3),
      bound(3, 4, 0, Infinity, 0.25),
      bound(4, 5, 0, Infinity, 1.16),
      bound(5, 1, 0.001, Infinity),
    ];
    for (const extra of [
      limited(3, 4, 14),
      { ...bound(3, 4, 14, Infinity), statement: null },
    ]) {
      const { value } = missStaged(
        AutoMovieKinematicsMomentTimes.solve({
          moments,
          durations: [...declared, extra],
          declared: declared.length,
          tolerance: 1e-3,
          events: [],
          wanted: [],
          cuts: [],
        }),
      );
      near(value.seconds[2]!, 0.2, "still");
      near(value.seconds[3]!, 0.5, "low");
      near(value.seconds[4]!, 0.75, "takeoff");
      near(value.seconds[5]!, 1.91, "stood");
      assert.deepEqual([...value.unmet], [declared.length]);
    }
  });

  test("a contradicting found push bound with a 0.6 s cut preserves pre-cut beats across horizons 2.1 and 1.4", (): void => {
    for (const horizon of [2.1, 1.4]) {
      // 0=begin, 1=end, 2=cut(0.6), 3=still(0.2), 4=low(0.5), 5=takeoff(0.75), 6=stood(1.91), 7=partFrom, 8=partTo
      const own = { path: ["way"], passes: [] };
      const moments: readonly IAutoMovieResolvedMoment[] = [
        moment(0),
        moment(horizon),
        moment(0.6),
        moment(),
        moment(),
        moment(),
        moment(),
        { ...moment(), statement: own },
        { ...moment(), statement: own },
      ];
      const declared: readonly IAutoMovieResolvedDuration[] = [
        bound(0, 3, 0, Infinity, 0.2),
        bound(3, 4, 0.001, Infinity, 0.3),
        bound(4, 5, 0, Infinity, 0.25),
        bound(5, 6, 0, Infinity, 1.16),
        bound(6, 1, 0.001, Infinity),
        { ...bound(0, 7, 0, 0), statement: own },
        { ...bound(5, 8, 0, 0), statement: own },
      ];
      const { value } = missStaged(
        AutoMovieKinematicsMomentTimes.solve({
          moments,
          durations: [...declared, limited(4, 5, 14)],
          declared: declared.length,
          tolerance: 1e-3,
          events: [],
          wanted: [],
          cuts: [{ moment: 2, from: 7, to: 8 }],
        }),
      );
      if (horizon === 2.1) {
        assert.ok(value.before !== null);
        near(value.before.seconds[3]!, 0.2, "before still (2.1)");
        near(value.before.seconds[4]!, 0.5, "before low (2.1)");
        near(value.before.seconds[5]!, 0.75, "before takeoff (2.1)");
        near(value.seconds[3]!, 0.2, "after still (2.1)");
        near(value.seconds[4]!, 0.5, "after low (2.1)");
      } else {
        // Under a 1.4 s horizon, beats scale proportionally rather than collapsing still to 0.
        assert.ok(value.seconds[3]! > 0.1, `still should not collapse: ${value.seconds[3]}`);
        assert.ok(
          value.seconds[4]! - value.seconds[3]! > 0.15,
          `crouch span should not collapse: ${value.seconds[4]! - value.seconds[3]!}`,
        );
      }
    }
  });

  test("a yielded rig limit still takes free slack when no author preference fixes its span", (): void => {
    const inside = (from: number): IAutoMovieResolvedDuration => ({
      ...bound(from, 1, 0, Infinity),
      statement: null,
    });
    const { value } = missStaged(
      AutoMovieKinematicsMomentTimes.solve({
        moments: [moment(0), moment(1.5), moment(), moment()],
        durations: [bound(0, 2, 1, 1), limited(2, 3, 2), inside(2), inside(3)],
        declared: 4,
        tolerance: 1e-3,
        events: [],
        wanted: [],
        cuts: [],
      }),
    );
    near(value.seconds[2]!, 1, "first span");
    near(value.seconds[3]!, 1.5, "yielded limit uses remaining slack");
    assert.deepEqual([...value.unmet], [1]);
  });

  test("a yielded declared bound still outranks an author preference", (): void => {
    const { value } = missStaged(
      AutoMovieKinematicsMomentTimes.solve({
        moments: [moment(0), moment(), moment()],
        durations: [bound(0, 2, 2, Infinity, 5), bound(0, 2, 0, 1)],
        declared: 2,
        tolerance: 1e-3,
        events: [],
        wanted: [],
        cuts: [],
      }),
    );
    near(value.seconds[2]!, 2, "yielded declared bound beats layer 1 wish");
    // Unyielded control still meets its preference.
    const clean = acceptStaged(
      AutoMovieKinematicsMomentTimes.solve({
        moments: [moment(0), moment(), moment()],
        durations: [bound(0, 2, 0, Infinity, 5)],
        declared: 1,
        tolerance: 1e-3,
        events: [],
        wanted: [],
        cuts: [],
      }),
    );
    near(clean.seconds[2]!, 5, "unyielded preference");
  });

  test("a yielded found bound takes all available slack without competing against an unyielded rig limit", (): void => {
    const { value } = missStaged(
      AutoMovieKinematicsMomentTimes.solve({
        moments: [moment(0), moment(1), moment()],
        durations: [
          bound(0, 2, 0, 1),
          limited(0, 2, 0.4),
          limited(0, 2, 2),
        ],
        declared: 2,
        tolerance: 1e-3,
        events: [],
        wanted: [],
        cuts: [],
      }),
    );
    near(value.seconds[2]!, 1, "yielded found bound uses full available slack");
    assert.deepEqual([...value.unmet], [2]);
  });
});
