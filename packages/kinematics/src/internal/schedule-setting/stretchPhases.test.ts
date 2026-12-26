import type {
  IAutoMovieResolvedPhase,
  IAutoMovieResolvedStatement,
  IAutoMovieStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { IPassState } from "../leg-solving/IPassState";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { readDeclaration } from "../staging-opening/readDeclaration";
import { bindPasses } from "../test/bindPasses";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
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
      speedViolation(Int32Array.of(0), Number.NaN, Number.NaN, 2),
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
});
