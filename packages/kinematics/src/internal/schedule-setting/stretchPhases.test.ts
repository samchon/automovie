import type {
  IAutoMovieResolvedPhase,
  IAutoMovieResolvedStatement,
  IAutoMovieStaging,
  IAutoMovieStagingResult,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { IPassState } from "../leg-solving/IPassState";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { readDeclaration } from "../staging-opening/readDeclaration";
import { FOUR_LEGGED_RIG } from "../test/FOUR_LEGGED_RIG";
import { TWO_LEGGED_RIG } from "../test/TWO_LEGGED_RIG";
import { bindPasses } from "../test/bindPasses";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createExcavatorRig } from "../test/trial/createExcavatorRig";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { placeGround } from "../test/trial/placeGround";
import { spanOf } from "../test/trial/spanOf";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { withTimed } from "../test/trial/withTimed";
import { nextReadingOf } from "./nextReadingOf";
import { setTimes } from "./setTimes";
import { stretchPhases } from "./stretchPhases";

const EMPTY: IPassState = {
  durations: [],
  limits: new Map(),
  wanted: [],
  counts: new Map(),
};

const valueOf = <Value>(
  result: IAutoMovieStagingResult<Value, unknown>,
): Value => {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
  return result.value;
};

const speedViolation = (
  bodies: Int32Array,
  start: number,
  end: number,
  factor: number,
): AutoMovieKinematicsBaseChecking.IViolation => ({
  of: {
    type: "limit",
    body: "a",
    part: "joint",
    field: "speed",
    limit: { value: 10, unit: "deg/s" },
  },
  statement: -1,
  bodies,
  interval: { start, end },
  worst: start,
  remains: { value: 10 * (factor - 1), unit: "deg/s" },
  certain: 10 * (factor - 1),
});

const buildTwoBodyTimed = (): ITimed => {
  const block = (id: string) =>
    createBlockRig({
      id,
      half: { x: 0.1, y: 0.1, z: 0.1 },
      mass: 2,
      sites: [],
    });
  const staging: IAutoMovieStaging = {
    ...TRIAL_SETTING,
    id: "two-body-stretch",
    end: atMoment("end"),
    bodies: [
      placeBody("a", block("a"), {}, true),
      placeBody("b", block("b"), {}, true),
    ],
    statements: [
      momentAt("begin", 0),
      momentAt("midA", 2),
      momentAt("midB", 2),
      momentAt("late", 4),
      momentAt("end", 6),
      {
        type: "path",
        id: "legA",
        during: spanOf(atMoment("begin"), atMoment("midA")),
        pace: { type: "eased" },
        course: {
          type: "points",
          frame: { type: "body", body: "a", frame: "aBody" },
          in: { type: "world" },
          attitude: { type: "free" },
          points: [{ place: { x: 0, y: 0, z: 0 } }, { place: { x: 1, y: 0, z: 0 } }],
        },
      },
      {
        type: "path",
        id: "legB",
        during: spanOf(atMoment("midB"), atMoment("late")),
        pace: { type: "eased" },
        course: {
          type: "points",
          frame: { type: "body", body: "b", frame: "bBody" },
          in: { type: "world" },
          attitude: { type: "free" },
          points: [{ place: { x: 0, y: 0, z: 0 } }, { place: { x: 1, y: 0, z: 0 } }],
        },
      },
    ],
  };
  const passes: IPasses = bindPasses();
  const declared = valueOf(
    readDeclaration({
      passes,
      staging,
      rig: () => {
        throw new Error("Inline.");
      },
    }),
  );
  return valueOf(setTimes({ passes, ...declared, ways: [], state: EMPTY }));
};

const momentOf = (timed: ITimed, id: string): number => {
  const index: number = timed.staging.moments.findIndex(
    (m) => m.statement?.path[m.statement.path.length - 1] === id,
  );
  assert.ok(index >= 0, `Missing moment ${id}`);
  return index;
};

describe("stretchPhases indexing and disjoint phase pruning", (): void => {
  test("multi-body violations keep declaration-order moment tie-breaking regardless of body order", (): void => {
    const timed: ITimed = buildTwoBodyTimed();
    const midA: number = momentOf(timed, "midA");
    const midB: number = momentOf(timed, "midB");
    assert.notEqual(midA, midB);
    assert.equal(timed.schedule.seconds[midA], 2);
    assert.equal(timed.schedule.seconds[midB], 2);

    const whole: IAutoMovieResolvedPhase = {
      ...timed.schedule.phases[0]!,
      from: momentOf(timed, "begin"),
      to: momentOf(timed, "end"),
      interval: { start: 0, end: 6 },
    };
    const singlePhaseTimed: ITimed = {
      ...timed,
      schedule: { ...timed.schedule, phases: [whole] },
    };

    const forward = stretchPhases(
      singlePhaseTimed,
      [speedViolation(Int32Array.of(0, 1), 1, 1, 1.5)],
      0.001,
    );
    const reversed = stretchPhases(
      singlePhaseTimed,
      [speedViolation(Int32Array.of(1, 0), 1, 1, 1.5)],
      0.001,
    );

    assert.equal(forward.length, 1);
    assert.equal(forward[0]!.bound.to, midA);
    assert.equal(forward[0]!.bound.least, 3);
    assert.deepEqual(reversed, forward);
  });

  test("handles point boundaries, final phase end, spanning intervals, and unsorted phases identically", (): void => {
    const timed: ITimed = buildTwoBodyTimed();
    const m0: number = momentOf(timed, "begin");
    const m2: number = momentOf(timed, "midA");
    const m4: number = momentOf(timed, "late");
    const m6: number = momentOf(timed, "end");
    const base: IAutoMovieResolvedPhase = timed.schedule.phases[0]!;
    const sortedPhases: readonly IAutoMovieResolvedPhase[] = [
      { ...base, from: m0, to: m2, interval: { start: 0, end: 2 } },
      { ...base, from: m2, to: m4, interval: { start: 2, end: 4 } },
      { ...base, from: m4, to: m4, interval: { start: 4, end: 4 } },
      { ...base, from: m4, to: m6, interval: { start: 4, end: 6 } },
    ];
    const unsortedPhases: readonly IAutoMovieResolvedPhase[] = [
      sortedPhases[3]!,
      sortedPhases[0]!,
      sortedPhases[2]!,
      sortedPhases[1]!,
    ];

    const violations: readonly AutoMovieKinematicsBaseChecking.IViolation[] = [
      speedViolation(Int32Array.of(0), 2, 2, 1.5),
      speedViolation(Int32Array.of(0), 6, 6, 2),
      speedViolation(Int32Array.of(0), 1, 5, 1.25),
      speedViolation(Int32Array.of(0), 7, 8, 2),
    ];

    const fromSorted = stretchPhases(
      { ...timed, schedule: { ...timed.schedule, phases: sortedPhases } },
      violations,
      0.001,
    );
    const fromUnsorted = stretchPhases(
      { ...timed, schedule: { ...timed.schedule, phases: unsortedPhases } },
      violations,
      0.001,
    );

    assert.deepEqual(
      fromSorted.map(({ bound: { from, to, least } }) => [from, to, least]),
      [
        [m0, m2, 2.5],
        [m2, m4, 3],
        [m4, m6, 4],
      ],
    );
    assert.deepEqual(fromUnsorted, fromSorted);
  });

  test("the time belongs to the moments of the body's own statement, whatever other moments share their seconds", (): void => {
    const timed: ITimed = buildTwoBodyTimed();
    // The playback ends when the statement does, and its end gives the group of both moments its number.
    const phase: IAutoMovieResolvedPhase = { ...timed.schedule.phases[0]!, from: momentOf(timed, "midA"), to: 1, interval: { start: 2, end: 4 } };
    const at = { ...timed, schedule: { ...timed.schedule, phases: [phase] } };
    for (const [start, end] of [[2, 4], [3, 3], [4, 4]] as const)
      assert.deepEqual(
        stretchPhases(at, [speedViolation(Int32Array.of(1), start, end, 1.5)], 0.001).map(({ bound: { from, to, least } }) => [from, to, least]),
        [[momentOf(timed, "midB"), momentOf(timed, "late"), 3]],
      );
  });

  describe.each([
    { who: "a machine", rig: createExcavatorRig(1), moves: { of: "boom" }, part: "boom", other: "stick", still: { of: "bucket", value: -20 } },
    { who: "a person", rig: TWO_LEGGED_RIG, moves: { of: "left-shank" }, part: "left-shank", other: "forearm", still: { of: "right-shank", value: 20 } },
    // One of two axes of a joint.
    { who: "a horse", rig: FOUR_LEGGED_RIG, moves: { of: "loin", axis: "flex" }, part: "loin.flex", other: "loin.side", still: { of: "fore-left-lower", value: 20 } },
  ])("a base that takes over a joint of $who in stated seconds", ({ rig, moves, part: moved, other, still }): void => {
    type Base = Extract<IAutoMovieStagingStatement, { readonly type: "base" }>;
    /** What is asked where a base takes the joint over within a staging of 1.5 seconds. */
    const asked = (props: {
      readonly base?: Partial<Base>;
      readonly part?: string;
      readonly end?: number;
      readonly isLast?: boolean;
    }): readonly number[] => {
      const { base, part = moved, end = 0.4, isLast = false } = props;
      const during = spanOf(atMoment("begin"), atMoment("end"));
      const holds: Base = {
        type: "base", id: "holds", body: "a", during, pace: { type: "keyed" }, ramp: 0.4,
        keys: [{ at: atMoment("begin"), values: [{ ...moves, value: 9 }] }],
        ...base,
      };
      const beside: Base = {
        type: "base", id: "beside", body: "a", during, pace: { type: "keyed" },
        keys: [{ at: atMoment("begin"), values: [still] }],
      };
      return withTimed({
        ...TRIAL_SETTING, id: "takes-over", end: atMoment("end"),
        bodies: [placeBody("a", rig, {}, true)],
        statements: [momentAt("begin", 0), momentAt("taken", 0.4), momentAt("end", 1.5), ...(isLast ? [beside, holds] : [holds, beside])],
      }, (timed) => stretchPhases(timed, [{
        of: { type: "limit", body: "a", part, field: "speed", limit: { value: 16, unit: "deg/s" } },
        statement: -1, bodies: Int32Array.of(0), interval: { start: 0, end }, worst: 0.2,
        remains: { value: 16, unit: "deg/s" }, certain: 16,
      }], 0.001).map(({ bound }) => bound.least));
    };

    test("a called-off base stops reading its coordinate and a namesake cannot hide a speed limit", () => {
      withTimed({
        ...TRIAL_SETTING, id: "reading", end: atMoment("end"),
        bodies: [placeBody("a", rig, {}, true)],
        statements: [
          momentAt("begin", 0), momentAt("cut", 0.4), momentAt("later", 0.8), momentAt("end", 1.5),
          {
            type: "base", id: "holds", body: "a", during: spanOf(atMoment("begin"), atMoment("end")),
            pace: { type: "keyed" }, ramp: 0.4,
            keys: ["begin", "later"].map((id) => ({ at: atMoment(id), values: [{ ...moves, value: 9 }] })),
          },
        ],
      }, (timed) => {
        const { staging } = timed;
        const body = staging.bodies[0]!;
        const axis = staging.statements.at(-1)!.coordinates[0]!.coordinates[0]!;
        const pieces = { body: 0, interval: { start: 0, end: 1.5 } };
        const cut = momentOf(timed, "cut");
        const statements = staging.statements.map((one) => one.statement.id === "holds"
          ? { ...one, cuts: Int32Array.of(cut) }
          : one);
        const clipped = { ...timed, staging: { ...staging, statements } };
        assert.equal(nextReadingOf(timed, pieces, axis, 0.4, []), 0.8);
        assert.equal(nextReadingOf(clipped, pieces, axis, 0, []), 0.4);
        assert.equal(nextReadingOf(clipped, pieces, axis, 0.4, []), 1.5);

        const { coordinates } = body.rig;
        const otherAxis = { ...coordinates[axis]!, of: moved, axis: null };
        const duplicate = { ...body, rig: { ...body.rig, coordinates: [...coordinates, otherAxis] } };
        const miss = {
          ...speedViolation(Int32Array.of(0), 0, 0.4, 2),
          of: { type: "limit", body: "a", part: moved, field: "speed", limit: { value: 10, unit: "deg/s" } },
        } as const;
        assert.deepEqual(stretchPhases(timed, [miss], 0.001), []);
        const shared = { ...timed, staging: { ...staging, bodies: [duplicate] } };
        assert.ok(stretchPhases(shared, [miss], 0.001).length > 0);
      });
    });

    test("a called-off base gives its remaining ramp time to the next movement", () => {
      withTimed({
        ...TRIAL_SETTING, id: "early-cut", end: atMoment("end"),
        bodies: [placeBody("a", rig, {}, true)],
        statements: [
          momentAt("begin", 0), momentAt("cut", 0.2), momentAt("end", 0.4),
          {
            type: "base", id: "held", body: "a", during: spanOf(atMoment("begin"), atMoment("end")),
            pace: { type: "keyed" }, ramp: 0.4,
            keys: [{ at: atMoment("begin"), values: [{ ...moves, value: 9 }] }],
          },
          {
            type: "base", id: "moving", body: "a", during: spanOf(atMoment("cut"), atMoment("end")),
            pace: { type: "keyed" },
            keys: [
              { at: atMoment("cut"), values: [{ ...moves, value: 9 }] },
              { at: atMoment("end"), values: [{ ...moves, value: 10 }] },
            ],
          },
        ],
      }, (timed) => {
        const { staging } = timed;
        const cut = momentOf(timed, "cut");
        const statements = staging.statements.map((one) => one.statement.id === "held"
          ? { ...one, cuts: Int32Array.of(cut) }
          : one);
        const clipped = { ...timed, staging: { ...staging, statements } };
        const miss = (start: number, end: number) => ({
          ...speedViolation(Int32Array.of(0), start, end, 2),
          of: { type: "limit", body: "a", part: moved, field: "speed", limit: { value: 10, unit: "deg/s" } },
        } as const);
        const before = miss(0.05, 0.15);
        const after = miss(0.25, 0.35);
        assert.deepEqual(stretchPhases(clipped, [before], 0.001), []);
        assert.deepEqual(
          stretchPhases(clipped, [before, after], 0.001).map(({ bound: { from, to, least } }) => [from, to, least]),
          [[cut, momentOf(timed, "end"), 0.4]],
        );
      });
    });

    test("its ramp asks for no time, because it lasts as long in a longer phase", (): void => {
      for (const isLast of [false, true]) assert.deepEqual(asked({ isLast }), []);
    });

    test("twice the speed that a limit allows asks for twice the span everywhere else", (): void => {
      // Another part of the body, and a movement that goes on behind the ramp.
      for (const props of [{ part: other }, { end: 0.9 }]) assert.deepEqual(asked(props), [3]);
      // A base that moves on during its ramp.
      const keys: Base["keys"] = [{ at: atMoment("begin"), values: [{ ...moves, value: 9 }] }, { at: atMoment("end"), values: [{ ...moves, value: 14 }] }];
      assert.deepEqual(asked({ base: { keys } }), [3]);
      // A ramp up to a moment lasts as long as that moment lets it.
      assert.deepEqual(asked({ base: { ramp: atMoment("taken") } }), [0.8]);
    });
  });

  test("scans statements only once across many violations and skips statement scan when all violations are disjoint", (): void => {
    const timed: ITimed = buildTwoBodyTimed();
    let statementReads: number = 0;
    const countedStatements: readonly IAutoMovieResolvedStatement[] =
      timed.staging.statements.map(
        (stmt) =>
          new Proxy(stmt, {
            get(target, prop, receiver) {
              if (prop === "statement") ++statementReads;
              return Reflect.get(target, prop, receiver);
            },
          }),
      );
    const base: IAutoMovieResolvedPhase = timed.schedule.phases[0]!;
    const phases: readonly IAutoMovieResolvedPhase[] = Array.from(
      { length: 12 },
      (_, idx) => ({
        ...base,
        interval: { start: idx * 0.5, end: (idx + 1) * 0.5 },
      }),
    );
    const instrumented: ITimed = {
      ...timed,
      staging: { ...timed.staging, statements: countedStatements },
      schedule: { ...timed.schedule, phases },
    };

    // Completely outside all phases: zero statement scans.
    assert.deepEqual(
      stretchPhases(
        instrumented,
        [speedViolation(Int32Array.of(0), 10, 12, 2)],
        0.001,
      ),
      [],
    );
    assert.equal(statementReads, 0);

    // 24 violations across 12 phases (0..5.75s): each statement scanned at most once.
    const many: readonly AutoMovieKinematicsBaseChecking.IViolation[] =
      Array.from({ length: 24 }, (_, idx) =>
        speedViolation(Int32Array.of(0), idx * 0.25, idx * 0.25, 1.5),
      );
    const bounds = stretchPhases(instrumented, many, 0.001);
    assert.equal(bounds.length, 12);
    assert.equal(statementReads, countedStatements.length);
  });

  test("ballistic flights under gravity and their takeoff/landing boundaries are not phase-scaled, while zero-gravity and distant grounded spans still scale", (): void => {
    const buildFlight = (gravityY: number): ITimed => {
      const staging: IAutoMovieStaging = {
        ...TRIAL_SETTING,
        gravity: { x: 0, y: gravityY, z: 0 },
        id: "ballistic-flight",
        end: atMoment("end"),
        bodies: [
          placeGround(),
          placeBody("a", TWO_LEGGED_RIG, { place: { ...TRIAL_ORIGIN, position: { x: 0, y: 0.9, z: 0 } } }),
        ],
        statements: [
          momentAt("begin", 0),
          momentAt("crouch", 0.2),
          momentAt("takeoff", 0.5),
          momentAt("land", 0.9),
          momentAt("end", 1.4),
          meetAt(
            "stand-left",
            spanOf(atMoment("begin"), atMoment("takeoff")),
            onBody("ground", "floor"),
            onBody("a", "left-sole"),
          ),
          meetAt(
            "land-left",
            spanOf(atMoment("land"), atMoment("end")),
            onBody("ground", "floor"),
            onBody("a", "left-sole"),
          ),
          {
            type: "base",
            id: "sinks",
            body: "a",
            during: spanOf(atMoment("begin"), atMoment("crouch")),
            pace: { type: "keyed" },
            keys: [
              { at: atMoment("begin"), values: [{ of: "left-shank", value: 0 }] },
              { at: atMoment("crouch"), values: [{ of: "left-shank", value: 30 }] },
            ],
          },
        ],
      };
      const passes: IPasses = bindPasses();
      const declared = valueOf(
        readDeclaration({
          passes,
          staging,
          rig: () => {
            throw new Error("Inline.");
          },
        }),
      );
      return valueOf(setTimes({ passes, ...declared, ways: [], state: EMPTY }));
    };

    const withGravity: ITimed = buildFlight(-9.81);
    const bodyIndex: number = 1;
    // Violations inside flight [0.5, 0.9], on push [0.2, 0.5] ending at takeoff, and on landing [0.9, 1.4] starting at touchdown.
    for (const point of [0.35, 0.7, 1.1]) {
      assert.deepEqual(
        stretchPhases(
          withGravity,
          [speedViolation(Int32Array.of(bodyIndex), point, point, 2)],
          0.001,
        ),
        [],
        `gravity flight/border at ${point} s must not phase-scale`,
      );
    }
    // Positive control 1: earlier grounded span [0, 0.2] not bordering flight [0.5, 0.9] still scales.
    const grounded = stretchPhases(
      withGravity,
      [speedViolation(Int32Array.of(bodyIndex), 0.1, 0.1, 2)],
      0.001,
    );
    assert.equal(grounded.length, 1);
    assert.equal(withGravity.schedule.seconds[grounded[0]!.bound.from], 0);
    assert.equal(withGravity.schedule.seconds[grounded[0]!.bound.to], 0.2);
    assert.equal(grounded[0]!.bound.least, 0.4);

    // Positive control 2: under zero gravity, the free-floating phase scales normally.
    const zeroGravity: ITimed = buildFlight(0);
    const floating = stretchPhases(
      zeroGravity,
      [speedViolation(Int32Array.of(bodyIndex), 0.7, 0.7, 2)],
      0.001,
    );
    assert.equal(floating.length, 1);
    assert.equal(zeroGravity.schedule.seconds[floating[0]!.bound.from], 0.5);
    assert.equal(zeroGravity.schedule.seconds[floating[0]!.bound.to], 0.9);
    assert.equal(floating[0]!.bound.least, 0.8);
  });

  test("a nonzero start rate blocks phase scaling for opening-span acceleration misses", (): void => {
    const build = (rate: number): ITimed => {
      const staging: IAutoMovieStaging = {
        ...TRIAL_SETTING,
        id: "start-rate-stretch",
        end: atMoment("end"),
        bodies: [
          placeBody(
            "a",
            TWO_LEGGED_RIG,
            {
              place: { ...TRIAL_ORIGIN, position: { x: 0, y: 0.9, z: 0 } },
              values: [{ of: "left-shank", value: 0, rate }],
            },
            true,
          ),
        ],
        statements: [
          momentAt("begin", 0),
          momentAt("mid", 1),
          momentAt("end", 2),
          {
            type: "base",
            id: "lift",
            body: "a",
            during: spanOf(atMoment("begin"), atMoment("end")),
            pace: { type: "keyed" },
            keys: [
              { at: atMoment("begin"), values: [{ of: "left-shank", value: 0 }] },
              { at: atMoment("mid"), values: [{ of: "left-shank", value: 30 }] },
              { at: atMoment("end"), values: [{ of: "left-shank", value: 60 }] },
            ],
          },
        ],
      };
      const passes: IPasses = bindPasses();
      const declared = valueOf(
        readDeclaration({
          passes,
          staging,
          rig: () => {
            throw new Error("Inline.");
          },
        }),
      );
      return valueOf(setTimes({ passes, ...declared, ways: [], state: EMPTY }));
    };

    const accelMiss = (
      start: number,
      end: number,
    ): AutoMovieKinematicsBaseChecking.IViolation => ({
      of: {
        type: "limit",
        body: "a",
        part: "left-shank",
        field: "acceleration",
        limit: { value: 100, unit: "deg/s2" },
      },
      statement: -1,
      bodies: Int32Array.of(0),
      interval: { start, end },
      worst: start,
      remains: { value: 300, unit: "deg/s2" },
      certain: 300,
    });

    const moving: ITimed = build(40);
    // Opening span [0, 1] touches birth with nonzero start rate -> non-monotonic, no phase stretch.
    assert.deepEqual(stretchPhases(moving, [accelMiss(0.2, 0.5)], 0.001), []);
    // Positive control 1: later span [1, 2] does not touch birth, so it still stretches.
    const later = stretchPhases(moving, [accelMiss(1.2, 1.5)], 0.001);
    assert.equal(later.length, 1);
    assert.equal(later[0]!.bound.least, 2);
    // Positive control 2: zero start rate allows opening span [0, 1] to stretch.
    const still: ITimed = build(0);
    const opening = stretchPhases(still, [accelMiss(0.2, 0.5)], 0.001);
    assert.equal(opening.length, 1);
    assert.equal(opening[0]!.bound.least, 2);
  });
});
