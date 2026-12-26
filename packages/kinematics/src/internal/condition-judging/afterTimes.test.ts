import type {
  IAutoMovieInstantReference,
  IAutoMovieRig,
  IAutoMovieStagingPredicate,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsConditionJudging } from "../../services/AutoMovieKinematicsConditionJudging";
import { acceptStaged } from "../test/acceptStaged";
import { playStated } from "../test/playStated";
import { readStaged } from "../test/readStaged";

const at = (id: string): IAutoMovieInstantReference => ({
  type: "instant",
  id,
});

function makeSliderRig(id: string): IAutoMovieRig {
  return {
    type: "rig",
    id,
    materials: [{ id: "steel" }],
    sites: [],
    links: [
      {
        id: "base",
        mass: null,
        solids: [],
      },
      {
        id: "arm",
        mass: null,
        solids: [
          {
            id: "tip",
            material: "steel",
            kind: "box",
            halfExtents: { x: 0.05, y: 0.05, z: 0.05 },
            transform: {
              position: { x: 0, y: 0, z: 0 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
          },
        ],
      },
    ],
    joints: [
      {
        id: "slide",
        parent: "base",
        child: "arm",
        frame: {
          position: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
        motion: {
          type: "axes",
          axes: [
            {
              id: "x",
              motion: "slide",
              direction: { x: 1, y: 0, z: 0 },
              rest: 0,
              range: { least: -10, most: 10 },
            },
          ],
        },
      },
    ],
  };
}

describe("after moment predicate (IAutoMovieStagingPredicateAfter)", (): void => {
  const reaches = (least: number): IAutoMovieStagingPredicate => ({
    type: "within",
    measure: {
      type: "coordinate",
      coordinate: { body: "mover", of: "slide", axis: "x" },
    },
    within: { least },
    tolerance: 0.001,
  });

  test("holds from the moment onward with right-inclusive/left-exclusive boundary, negation, and bounded windows", (): void => {
    const rig: IAutoMovieRig = makeSliderRig("mover");
    const statements: readonly IAutoMovieStagingStatement[] = [
      {
        type: "condition",
        id: "past-deadline",
        when: { type: "interval", from: at("start"), to: null },
        that: { type: "after", moment: at("deadline") },
      },
      {
        type: "condition",
        id: "before-deadline",
        when: { type: "interval", from: at("start"), to: null },
        that: { type: "not", of: { type: "after", moment: at("deadline") } },
      },
      {
        type: "condition",
        id: "between-gates",
        when: { type: "interval", from: at("start"), to: null },
        that: {
          type: "all",
          of: [
            { type: "after", moment: at("open") },
            { type: "not", of: { type: "after", moment: at("close") } },
          ],
        },
      },
    ];
    const played = playStated({
      end: 6,
      instants: { open: 1.5, deadline: 2.5, close: 4.0 },
      bodies: [{ id: "mover", rig, values: { "slide.x": [0, 1] } }],
      statements,
    });

    // 1. Basic `after(deadline)` over [0, 6]: nearest on [0, 2.5], met on [2.5, 6], first = 2.5.
    const pastIdx: number = played.numberOf("past-deadline");
    const past = acceptStaged(
      AutoMovieKinematicsConditionJudging.judge({
        staging: played.staging,
        schedule: played.schedule,
        motion: played.motion,
        statement: pastIdx,
        interval: { start: 0, end: 6 },
        side: "right",
        first: true,
      }),
    );
    assert.equal(past.first, 2.5);
    assert.deepEqual(
      past.windows.map(({ interval, outcome }) => [
        interval.start,
        interval.end,
        outcome.type,
      ]),
      [[0, 2.5, "nearest"]],
    );
    const pastAll = acceptStaged(
      AutoMovieKinematicsConditionJudging.judge({
        staging: played.staging,
        schedule: played.schedule,
        motion: played.motion,
        statement: pastIdx,
        interval: { start: 0, end: 6 },
        side: "right",
        first: false,
      }),
    );
    assert.deepEqual(
      pastAll.windows.map(({ interval, outcome }) => [
        interval.start,
        interval.end,
        outcome.type,
      ]),
      [
        [0, 2.5, "nearest"],
        [2.5, 6, "met"],
      ],
    );

    // Exact boundary semantics at 2.5: right -> met, left -> nearest.
    const atRight = acceptStaged(
      AutoMovieKinematicsConditionJudging.judge({
        staging: played.staging,
        schedule: played.schedule,
        motion: played.motion,
        statement: pastIdx,
        interval: { start: 2.5, end: 2.5 },
        side: "right",
        first: false,
      }),
    );
    assert.equal(atRight.windows[0]?.outcome.type, "met");
    const atLeft = acceptStaged(
      AutoMovieKinematicsConditionJudging.judge({
        staging: played.staging,
        schedule: played.schedule,
        motion: played.motion,
        statement: pastIdx,
        interval: { start: 2.5, end: 2.5 },
        side: "left",
        first: false,
      }),
    );
    assert.equal(atLeft.windows[0]?.outcome.type, "nearest");

    // Strictly past deadline and at end of staging: both sides are met.
    for (const sec of [3.0, 6.0]) {
      for (const side of ["left", "right"] as const) {
        const res = acceptStaged(
          AutoMovieKinematicsConditionJudging.judge({
            staging: played.staging,
            schedule: played.schedule,
            motion: played.motion,
            statement: pastIdx,
            interval: { start: sec, end: sec },
            side,
            first: false,
          }),
        );
        assert.equal(res.windows[0]?.outcome.type, "met");
      }
    }

    // 2. Negation `not(after(deadline))`: met on [0, 2.5], nearest on [2.5, 6].
    const beforeAll = acceptStaged(
      AutoMovieKinematicsConditionJudging.judge({
        staging: played.staging,
        schedule: played.schedule,
        motion: played.motion,
        statement: played.numberOf("before-deadline"),
        interval: { start: 0, end: 6 },
        side: "right",
        first: false,
      }),
    );
    assert.deepEqual(
      beforeAll.windows.map(({ interval, outcome }) => [
        interval.start,
        interval.end,
        outcome.type,
      ]),
      [
        [0, 2.5, "met"],
        [2.5, 6, "nearest"],
      ],
    );

    // 3. Bounded window `all([after(open), not(after(close))])`: met strictly on [1.5, 4.0].
    const gateAll = acceptStaged(
      AutoMovieKinematicsConditionJudging.judge({
        staging: played.staging,
        schedule: played.schedule,
        motion: played.motion,
        statement: played.numberOf("between-gates"),
        interval: { start: 0, end: 6 },
        side: "right",
        first: false,
      }),
    );
    assert.deepEqual(
      gateAll.windows.map(({ interval, outcome }) => [
        interval.start,
        interval.end,
        outcome.type,
      ]),
      [
        [0, 1.5, "nearest"],
        [1.5, 4.0, "met"],
        [4.0, 6, "nearest"],
      ],
    );
  });

  test("event disjunction with after(deadline) ends a wait without any dummy condition, supports offsets, and handles never-coming moments", (): void => {
    const rig: IAutoMovieRig = makeSliderRig("mover");
    const statements: readonly IAutoMovieStagingStatement[] = [
      // Early reach (x = 2 at t = 2s) beats late deadline (t = 4s).
      {
        type: "instant",
        id: "met-early",
        at: {
          type: "event",
          after: at("start"),
          that: {
            type: "any",
            of: [reaches(2), { type: "after", moment: at("late") }],
          },
        },
      },
      // Missed reach (x = 10 never reached on [0, 6]) fires at exact offset deadline (0 + 1.25 = 1.25s).
      {
        type: "instant",
        id: "met-deadline",
        at: {
          type: "event",
          after: at("start"),
          that: {
            type: "any",
            of: [
              reaches(10),
              {
                type: "after",
                moment: { type: "instant", id: "start", offset: 1.25 },
              },
            ],
          },
        },
      },
      // Never-coming event moment.
      {
        type: "instant",
        id: "never-event",
        at: {
          type: "event",
          after: at("start"),
          that: reaches(99),
        },
      },
      {
        type: "condition",
        id: "after-never",
        when: { type: "interval", from: at("start"), to: null },
        that: { type: "after", moment: at("never-event") },
      },
      {
        type: "condition",
        id: "not-after-never",
        when: { type: "interval", from: at("start"), to: null },
        that: { type: "not", of: { type: "after", moment: at("never-event") } },
      },
    ];
    const played = playStated({
      end: 6,
      instants: { late: 4.0 },
      happened: { "met-early": 2.0, "met-deadline": 1.25, "never-event": null },
      bodies: [{ id: "mover", rig, values: { "slide.x": [0, 1] } }],
      statements,
    });

    // Zero dummy condition statements were needed for either event!
    const earlyRes = acceptStaged(
      AutoMovieKinematicsConditionJudging.judge({
        staging: played.staging,
        schedule: played.schedule,
        motion: played.motion,
        statement: played.numberOf("met-early"),
        interval: { start: 0, end: 6 },
        side: "right",
        first: true,
      }),
    );
    assert.ok(
      earlyRes.first !== null && Math.abs(earlyRes.first - 2.0) <= 0.002,
      `expected early reach near 2.0 s, got ${earlyRes.first}`,
    );

    const deadlineRes = acceptStaged(
      AutoMovieKinematicsConditionJudging.judge({
        staging: played.staging,
        schedule: played.schedule,
        motion: played.motion,
        statement: played.numberOf("met-deadline"),
        interval: { start: 0, end: 6 },
        side: "right",
        first: true,
      }),
    );
    assert.equal(deadlineRes.first, 1.25);

    // Never-coming moment -> after is false everywhere, not(after) is true everywhere.
    const afterNever = acceptStaged(
      AutoMovieKinematicsConditionJudging.judge({
        staging: played.staging,
        schedule: played.schedule,
        motion: played.motion,
        statement: played.numberOf("after-never"),
        interval: { start: 0, end: 6 },
        side: "right",
        first: true,
      }),
    );
    assert.equal(afterNever.first, null);
    assert.equal(afterNever.windows[0]?.outcome.type, "nearest");

    const notAfterNever = acceptStaged(
      AutoMovieKinematicsConditionJudging.judge({
        staging: played.staging,
        schedule: played.schedule,
        motion: played.motion,
        statement: played.numberOf("not-after-never"),
        interval: { start: 0, end: 6 },
        side: "right",
        first: true,
      }),
    );
    assert.equal(notAfterNever.first, 0);
    assert.equal(notAfterNever.windows[0]?.outcome.type, "met");
  });

  test("readMoment propagates after(deadline) to a choice at the event instant, and readStaging validates references without unused-moment warnings or spurious ordering", (): void => {
    const rig: IAutoMovieRig = makeSliderRig("mover");
    const played = playStated({
      end: 5,
      instants: { deadline: 2.0 },
      happened: { met: 2.0 },
      bodies: [{ id: "mover", rig, values: { "slide.x": [0, 0.5] } }],
      statements: [
        {
          type: "instant",
          id: "met",
          at: {
            type: "event",
            after: at("start"),
            that: {
              type: "any",
              of: [reaches(10), { type: "after", moment: at("deadline") }],
            },
          },
        },
        {
          type: "choice",
          id: "outcome",
          at: at("met"),
          groups: [
            { id: "hit", when: reaches(10), statements: [] },
            {
              id: "timed-out",
              when: { type: "after", moment: at("deadline") },
              statements: [],
            },
            { id: "otherwise", statements: [] },
          ],
        },
      ],
    });
    const choice = played.staging.choices[0]!;
    const hitCond = choice.when[0]!;
    const timeoutCond = choice.when[1]!;

    // At t = 2.0 from the left: `hit` is false, while `timed-out` (`after(deadline)`) is true via `readMoment`!
    const hitJudged = acceptStaged(
      AutoMovieKinematicsConditionJudging.judge({
        staging: played.staging,
        schedule: played.schedule,
        motion: played.motion,
        statement: hitCond,
        interval: { start: 2.0, end: 2.0 },
        side: "left",
        first: false,
      }),
    );
    assert.equal(hitJudged.windows[0]?.outcome.type, "nearest");

    const timeoutJudged = acceptStaged(
      AutoMovieKinematicsConditionJudging.judge({
        staging: played.staging,
        schedule: played.schedule,
        motion: played.motion,
        statement: timeoutCond,
        interval: { start: 2.0, end: 2.0 },
        side: "left",
        first: false,
      }),
    );
    assert.equal(timeoutJudged.windows[0]?.outcome.type, "met");

    // Reading check: (a) moment used only by `after` gets 0 warnings; (b) two `after` predicates in `any.of`
    // in reverse order (later before earlier) produce ZERO spurious duration conflict; (c) missing moment is refused.
    const readClean = readStaged({
      type: "staging",
      id: "after-clean",
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      gravity: { x: 0, y: -9.81, z: 0 },
      clearance: null,
      end: at("last"),
      bodies: [
        {
          id: "mover",
          rig,
          fixed: false,
          start: {
            in: { type: "world" },
            place: {
              position: { x: 0, y: 0, z: 0 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
            values: [],
          },
        },
      ],
      statements: [
        { type: "instant", id: "start", at: { type: "second", second: 0 } },
        { type: "instant", id: "early", at: { type: "second", second: 1 } },
        { type: "instant", id: "later", at: { type: "second", second: 2 } },
        { type: "instant", id: "last", at: { type: "second", second: 4 } },
        {
          type: "instant",
          id: "first-of-two",
          at: {
            type: "event",
            after: at("start"),
            that: {
              type: "any",
              of: [
                { type: "after", moment: at("later") },
                { type: "after", moment: at("early") },
              ],
            },
          },
        },
      ],
    });
    assert.equal(readClean.success, true);
    assert.equal(readClean.warnings?.length ?? 0, 0);

    const readMissing = readStaged({
      type: "staging",
      id: "after-missing",
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      gravity: { x: 0, y: -9.81, z: 0 },
      clearance: null,
      end: at("last"),
      bodies: [],
      statements: [
        { type: "instant", id: "start", at: { type: "second", second: 0 } },
        { type: "instant", id: "last", at: { type: "second", second: 4 } },
        {
          type: "condition",
          id: "bad",
          when: { type: "interval", from: at("start"), to: null },
          that: { type: "after", moment: at("no-such-moment") },
        },
      ],
    });
    assert.equal(readMissing.success, false);
    assert.ok(readMissing.errors.some(({ kind }) => kind === "reference"));
  });
});
