import type {
  IAutoMovieResolvedPhase,
  IAutoMovieStaging,
  IAutoMovieStagingOpponentLimit,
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
import { createRowRig } from "../test/trial/createRowRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { setTimes } from "./setTimes";
import { stretchPhases } from "./stretchPhases";
import { stretchTimes } from "./stretchTimes";

const EMPTY: IPassState = { durations: [], limits: new Map(), wanted: [], counts: new Map() };

const valueOf = <Value>(result: IAutoMovieStagingResult<Value, unknown>): Value => {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
  return result.value;
};

/** Two boxes of which none reads the other, over 4 seconds in two phases of 2. */
const timeBoxes = (): ITimed => {
  const block = (id: string) => createBlockRig({ id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2, sites: [] });
  const staging: IAutoMovieStaging = {
    ...TRIAL_SETTING, id: "boxes", end: atMoment("end"),
    bodies: [placeBody("a", block("a"), {}, true), placeBody("b", block("b"), {}, true)],
    statements: [momentAt("begin", 0), momentAt("end", 4)],
  };
  const passes: IPasses = bindPasses();
  const declared = valueOf(readDeclaration({ passes, staging, rig: () => { throw new Error("Every body states its rig in place."); } }));
  const timed: ITimed = valueOf(setTimes({ passes, ...declared, ways: [], state: EMPTY }));
  const whole: IAutoMovieResolvedPhase = timed.schedule.phases[0]!;
  return {
    ...timed,
    schedule: {
      ...timed.schedule,
      phases: [[0, 2], [2, 4]].map(([start, end]) => ({ ...whole, interval: { start: start!, end: end! } })),
    },
  };
};

/** A joint of a body that turns some times as fast as it may, on every way or by its cubic alone. */
const tooFast = (body: number, worst: number, times: number, every: number = times): AutoMovieKinematicsBaseChecking.IViolation => ({
  of: { type: "limit", body: body === 0 ? "a" : "b", part: "joint", field: "speed", limit: { value: 10, unit: "deg/s" } },
  statement: -1,
  bodies: Int32Array.of(body),
  interval: { start: worst, end: worst },
  worst,
  remains: { value: 10 * (times - 1), unit: "deg/s" },
  certain: 10 * (every - 1),
});

describe("More time for a step that exceeds a limit of its rig", (): void => {
  const timed: ITimed = timeBoxes();
  const stepOf = (body: number): number => timed.steps.findIndex(({ stretches }) => stretches.some((one) => one.body === body));
  /** Every bound that holds makes the staging a second longer. One that is refused gives way. */
  const allow = (refused: readonly number[] = []) => (state: IPassState): IAutoMovieStagingResult<ITimed> => {
    const held: number = state.durations.filter(({ bound }) => !refused.includes(bound.least)).length;
    const seconds: Float64Array = timed.schedule.seconds.map((second, moment) => (moment === 1 ? second + held : second));
    return { success: true, value: { ...timed, schedule: { ...timed.schedule, seconds } } };
  };
  const leastOf = (state: IPassState | undefined): readonly number[] | undefined => state?.durations.map(({ bound }) => bound.least);

  test("the least factor follows from the limit, and the round counts for this step alone", (): void => {
    const { next, rounds } = stretchTimes(timed, EMPTY, stepOf(0), [tooFast(0, 1, 1.5)], allow());
    assert.deepEqual(leastOf(next?.state), [3]);
    assert.deepEqual([[...(next?.state.counts.values() ?? [])], rounds], [[1], []]);
    const other = stretchTimes(timed, next!.state, stepOf(1), [tooFast(1, 1, 1.5)], allow());
    assert.deepEqual([...other.next!.state.counts.values()], [1, 1]);
  });

  test("a step leaves what belongs to another one alone", (): void => {
    assert.deepEqual(stretchTimes(timed, EMPTY, stepOf(1), [tooFast(0, 1, 1.5)], allow()), { next: null, rounds: [] });
  });

  test("after one round the limit is told and no time is set", (): void => {
    const { state } = stretchTimes(timed, EMPTY, stepOf(0), [tooFast(0, 1, 1.5)], allow()).next!;
    const last = stretchTimes(timed, state, stepOf(0), [tooFast(0, 1, 1.5)], () => assert.fail("No further times are set."));
    assert.deepEqual(last, {
      next: null,
      rounds: [{ work: "duration", bodies: ["a"], interval: { start: 1, end: 1 }, rounds: 1, remains: { value: 5, unit: "deg/s" } }],
    });
  });

  test("what is asked before the corrections leaves the round behind them", (): void => {
    const { state } = stretchTimes(timed, EMPTY, stepOf(0), [tooFast(0, 1, 1.5)], allow(), "before").next!;
    const refuse = () => assert.fail("No further times are set.");
    assert.equal(stretchTimes(timed, state, stepOf(0), [tooFast(0, 1, 1.5)], refuse, "before").rounds[0]?.rounds, 1);
    const { next } = stretchTimes(timed, state, stepOf(0), [tooFast(0, 1, 1.5)], allow());
    assert.deepEqual([...next!.state.counts.values()], [1, 1]);
  });

  test("a bound that a declared second forbids is told and keeps no other from its time", (): void => {
    const both: readonly AutoMovieKinematicsBaseChecking.IViolation[] = [tooFast(0, 1, 1.5), tooFast(0, 3, 2)];
    const one = stretchTimes(timed, EMPTY, stepOf(0), both, allow([3])).next;
    // Both stay asked for, because other times may leave room for the refused one.
    assert.deepEqual([leastOf(one?.state), one?.timed.schedule.seconds[1]], [[3, 4], timed.schedule.seconds[1]! + 1]);
    const none = stretchTimes(timed, EMPTY, stepOf(0), both, allow([3, 4]));
    assert.equal(none.next, null);
    assert.deepEqual(none.rounds.map(({ rounds, remains }) => [rounds, remains.value]), [[0, 5], [0, 10]]);
  });

  test("only what every way through the poses passes asks for time", (): void => {
    assert.deepEqual(leastOf(stretchTimes(timed, EMPTY, stepOf(0), [tooFast(0, 1, 1.5, 1.25)], allow()).next?.state), [2.5]);
    const joined = stretchTimes(timed, EMPTY, stepOf(0), [tooFast(0, 1, 1.5, 1)], () => assert.fail("No times are set."));
    assert.deepEqual(joined, { next: null, rounds: [] });
  });

  test("what would gain less time than the tolerance asks for no round", (): void => {
    const { time } = timed.staging.staging.tolerance;
    const barely = stretchTimes(timed, EMPTY, stepOf(0), [tooFast(0, 1, 1 + time / 4)], () => assert.fail("No times are set."));
    assert.deepEqual(barely, { next: null, rounds: [] });
  });

  test("where the seconds stand nothing is asked", (): void => {
    assert.deepEqual(stretchTimes(timed, EMPTY, stepOf(0), [tooFast(0, 1, 1.5)], null), { next: null, rounds: [] });
  });

  test("stretchPhases scopes a violation to its body-owned moment sub-span inside a longer phase", (): void => {
    const block = (id: string) => createBlockRig({ id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2, sites: [] });
    const staging: IAutoMovieStaging = {
      ...TRIAL_SETTING, id: "multi-leg", end: atMoment("end"),
      bodies: [placeBody("a", block("a"), {}, true)],
      statements: [
        momentAt("begin", 0),
        momentAt("mid", 2),
        momentAt("end", 6),
        {
          type: "path", id: "leg1", during: spanOf(atMoment("begin"), atMoment("mid")), pace: { type: "eased" },
          course: { type: "points", frame: { type: "body", body: "a", frame: "aBody" }, in: { type: "world" }, attitude: { type: "free" }, points: [{ place: { x: 0, y: 0, z: 0 } }, { place: { x: 1, y: 0, z: 0 } }] },
        },
        {
          type: "path", id: "leg2", during: spanOf(atMoment("mid"), atMoment("end")), pace: { type: "eased" },
          course: { type: "points", frame: { type: "body", body: "a", frame: "aBody" }, in: { type: "world" }, attitude: { type: "free" }, points: [{ place: { x: 1, y: 0, z: 0 } }, { place: { x: 2, y: 0, z: 0 } }] },
        },
      ],
    };
    const passes: IPasses = bindPasses();
    const declared = valueOf(readDeclaration({ passes, staging, rig: () => { throw new Error("Inline."); } }));
    const multi: ITimed = valueOf(setTimes({ passes, ...declared, ways: [], state: EMPTY }));
    // One contact phase spans [0, 6], with body-owned moment `mid` at 2 s splitting [0, 2] and [2, 6].
    assert.equal(multi.schedule.phases.length, 1);
    const bounds = stretchPhases(multi, [tooFast(0, 1, 1.5)], 0.001);
    assert.equal(bounds.length, 1);
    const [{ bound }] = bounds;
    assert.equal(multi.schedule.seconds[bound.from], 0);
    assert.equal(multi.schedule.seconds[bound.to], 2);
    assert.equal(bound.least, 3);
  });

  test("state.durations refuses non-monotonic phase scaling when fixed nonzero endpoint rates exist (S3 counterexample)", (): void => {
    // Fixed nonzero rate u = v = 1 over d = 1 with limit A = 0.4 is feasible at h = 1 (a = 0)
    // and infeasible at h = 2 (weighted mean 0.5 > 0.4). Storing least > 2 would forbid h = 1.
    const rig = createRowRig("rail", ["shaft"], { speed: 10, acceleration: 0.4 });
    const build = (rate: number, asBase: boolean): ITimed => {
      const staging: IAutoMovieStaging = {
        ...TRIAL_SETTING,
        id: "fixed-rate-s3",
        end: atMoment("end"),
        bodies: [placeBody("rail", rig, {}, true)],
        statements: [
          momentAt("begin", 0),
          momentAt("end", 2),
          asBase
            ? {
                type: "base",
                id: "hold",
                body: "rail",
                during: spanOf(atMoment("begin"), atMoment("end")),
                pace: { type: "keyed" },
                keys: [
                  { at: atMoment("begin"), values: [{ of: "shaft", axis: "turn", value: 0, rate }] },
                  { at: atMoment("end"), values: [{ of: "shaft", axis: "turn", value: 1, rate }] },
                ],
              }
            : {
                type: "keys",
                id: "drive",
                body: "rail",
                pace: { type: "keyed" },
                keys: [
                  { at: atMoment("begin"), values: [{ of: "shaft", axis: "turn", value: 0, rate }] },
                  { at: atMoment("end"), values: [{ of: "shaft", axis: "turn", value: 1, rate }] },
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

    const accelLimit: IAutoMovieStagingOpponentLimit = {
      type: "limit",
      body: "rail",
      part: "shaft",
      field: "acceleration",
      limit: { value: 0.4, unit: "deg/s2" },
    };
    const accelMiss: AutoMovieKinematicsBaseChecking.IViolation = {
      of: accelLimit,
      statement: -1,
      bodies: Int32Array.of(0),
      interval: { start: 0, end: 2 },
      worst: 1,
      remains: { value: 0.1, unit: "deg/s2" },
      certain: 0.1,
    };

    // Both keys and base statements with nonzero endpoint rates must NOT store a phase-scaled bound.
    for (const asBase of [false, true]) {
      const nonMonotone: ITimed = build(1, asBase);
      const result = stretchTimes(
        nonMonotone,
        EMPTY,
        0,
        [accelMiss],
        () => assert.fail("No non-monotonic bound may enter state.durations."),
      );
      assert.deepEqual(result, { next: null, rounds: [] });
    }

    // Direct proven-monotone duration bounds still pass through to state.durations.
    const fixedTimed: ITimed = build(1, false);
    const direct = {
      statement: -1,
      bound: {
        from: fixedTimed.schedule.phases[0]!.from,
        to: fixedTimed.schedule.phases[0]!.to,
        least: 3,
        most: Infinity,
        prefers: null,
        statement: null,
        limit: accelLimit,
      },
    };
    const withDirect = stretchTimes(
      fixedTimed,
      EMPTY,
      0,
      [{ ...accelMiss, duration: direct }],
      () => ({
        success: true,
        value: {
          ...fixedTimed,
          schedule: {
            ...fixedTimed.schedule,
            seconds: fixedTimed.schedule.seconds.map((s, idx) => (idx === 1 ? 3 : s)),
          },
        },
      }),
    );
    assert.deepEqual(leastOf(withDirect.next?.state), [3]);

    // Positive control: zero endpoint rates ARE monotonic in duration and still stretch.
    const restToRest: ITimed = build(0, false);
    const stretched = stretchTimes(
      restToRest,
      EMPTY,
      0,
      [accelMiss],
      (state) => ({
        success: true,
        value: {
          ...restToRest,
          schedule: {
            ...restToRest.schedule,
            seconds: restToRest.schedule.seconds.map((s, idx) => (idx === 1 ? s + state.durations.length : s)),
          },
        },
      }),
    );
    assert.equal(stretched.next?.state.durations.length, 1);
    assert.ok(stretched.next!.state.durations[0]!.bound.least > 2.2);

    // Positive control: mean-speed bound |dq|/h <= V remains monotonic even with nonzero endpoint rates.
    const speedMiss: AutoMovieKinematicsBaseChecking.IViolation = {
      of: {
        type: "limit",
        body: "rail",
        part: "shaft",
        field: "speed",
        limit: { value: 10, unit: "deg/s" },
      },
      statement: -1,
      bodies: Int32Array.of(0),
      interval: { start: 0, end: 2 },
      worst: 1,
      remains: { value: 5, unit: "deg/s" },
      certain: 5,
    };
    assert.equal(stretchPhases(fixedTimed, [speedMiss], 0.001).length, 1);
  });
});
