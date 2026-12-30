import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieStaging, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { HORSE_TROTS_STAGING } from "../internal/test/HORSE_TROTS_STAGING";
import { PERSON_LIFTS_STAGING } from "../internal/test/PERSON_LIFTS_STAGING";
import { acceptStaged } from "../internal/test/acceptStaged";
import { bindPasses } from "../internal/test/bindPasses";
import { evaluateStagedCurve } from "../internal/test/evaluateStagedCurve";
import { readStaged } from "../internal/test/readStaged";
import { stageSixLegged } from "../internal/test/stageSixLegged";
import { atMoment } from "../internal/test/trial/atMoment";
import { momentAt } from "../internal/test/trial/momentAt";
import { near } from "../internal/test/trial/near";
import { turnBy } from "../internal/test/trial/turnBy";
import { AutoMovieKinematicsStatementReads } from "./AutoMovieKinematicsStatementReads";
import { AutoMovieKinematicsTimeSetting } from "./AutoMovieKinematicsTimeSetting";
import { AutoMovieKinematicsWayLaying } from "./AutoMovieKinematicsWayLaying";

describe("AutoMovieKinematicsTimeSetting", (): void => {
  test("turns at each keyed second from a shifted start, including between points", (): void => {
    for (const start of [0, 0.7]) for (const last of [3, 2.2]) {
      const at = (time: number) => atMoment("origin", start + time);
      const keys = [0, 0.2, 3].map((time, index) => ({
        at: at(time), rotation: turnBy("y", 50 * index), rate: { x: 0, y: 20, z: 0 },
      }));
      const staging = acceptStaged(readStaged({
        ...stageSixLegged([
          momentAt("origin", 0),
          {
            type: "path", id: "cross", during: { type: "interval", from: at(0), to: at(3) }, pace: { type: "keyed" },
            course: {
              type: "points", frame: { type: "body", body: "walker" }, in: { type: "world" },
              points: [0, 1.3, last].map((time) => ({ at: at(time), place: { x: time, y: 0.4, z: 0 } })),
              attitude: { type: "keyed", keys },
            },
          },
        ]),
        end: at(3),
      }));
      const findings: string[] = [];
      const passes: ReturnType<typeof bindPasses> = {
        ...bindPasses(), tell: ({ reason }) => { findings.push(reason); },
      };
      const reads = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging }));
      const ways = acceptStaged(AutoMovieKinematicsWayLaying.lay({ passes, staging, reads }));
      const timed = acceptStaged(AutoMovieKinematicsTimeSetting.set({
        passes, staging, reads, ways, state: { durations: [], limits: new Map(), wanted: [] },
      }));
      const { attitude, place } = timed.ways[0]!;
      for (const [index, second] of [start, start + 0.2, start + 3].entries()) {
        const [, y = 0, , w = 0] = evaluateStagedCurve(attitude, second);
        const [, dy = 0, , dw = 0] = evaluateStagedCurve(attitude, second, 1);
        near(2 * AutoMovieGeometryMath.degrees(AutoMovieGeometryMath.atan2(y, w)), 50 * index, 1e-8, "turn in degrees");
        near(2 * AutoMovieGeometryMath.degrees(w * dy - y * dw), 20, 1e-8, "degrees per second");
      }
      for (const second of [1.3, last, 3])
        near(evaluateStagedCurve(place, start + second)[0]!, Math.min(second, last), 1e-9, "keyed position");
      assert.deepEqual(findings, []);
    }
  });

  test("open, settle, and set schedule moments, unresolved events, and cuts across unrelated stagings and time scales", (): void => {
    const passes = bindPasses();
    for (const declared of [PERSON_LIFTS_STAGING, HORSE_TROTS_STAGING, EXCAVATOR_DIGS_STAGING]) {
      const staging = acceptStaged(readStaged(declared));
      const reads = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging }));
      const opened = AutoMovieKinematicsTimeSetting.open(staging);
      assert.equal(opened.moments.length, staging.moments.length);
      const timed = acceptStaged(AutoMovieKinematicsTimeSetting.set({
        passes,
        staging,
        reads,
        ways: [],
        state: { durations: [], limits: new Map(), wanted: [] },
      }));
      assert.equal(timed.schedule.seconds[0], 0);
      assert.ok(timed.schedule.seconds[1]! >= 0);
    }

    // Test settle with an unreachable event moment across multiple time scales.
    for (const timeScale of [0.1, 25]) {
      const statements: readonly IAutoMovieStagingStatement[] = [
        { type: "instant", id: "start", at: { type: "second", second: 0 } },
        { type: "instant", id: "finish", at: { type: "second", second: 2 * timeScale } },
        {
          type: "instant",
          id: "never-hit",
          at: {
            type: "event",
            after: { type: "instant", id: "start" },
            that: { type: "within", measure: { type: "distance", from: { type: "world" }, to: { type: "body", body: "walker", frame: "hub" } }, within: { most: 0.01 } },
          },
        },
        {
          type: "condition",
          id: "after-event",
          when: { type: "moment", at: { type: "instant", id: "never-hit" } },
          that: { type: "within", measure: { type: "distance", from: { type: "world" }, to: { type: "body", body: "walker", frame: "hub" } }, within: { most: 9 } },
        },
      ];
      const declared: IAutoMovieStaging = { ...stageSixLegged(statements), end: { type: "instant", id: "finish" } };
      const staging = acceptStaged(readStaged(declared));
      const opened = AutoMovieKinematicsTimeSetting.open(staging);
      // The undecided event appears in opened.events with second: null.
      assert.ok(opened.events.some((e) => e.second === null));
      const reads = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging }));
      const timed = acceptStaged(AutoMovieKinematicsTimeSetting.set({
        passes,
        staging,
        reads,
        ways: [],
        state: { durations: [], limits: new Map(), wanted: [] },
      }));
      assert.ok(Math.abs(timed.schedule.seconds[1]! - 2 * timeScale) < 1e-9 * timeScale);
      const settled = AutoMovieKinematicsTimeSetting.settle(staging, timed.schedule.seconds);
      // Statement starting at the never-coming event is muted (from = -1, to = -1) by settle.
      assert.ok(settled.statements.some((s) => s.address.path[0] === "after-event" && s.from === -1 && s.to === -1));
      // Settling a staging whose moments are all finite returns it unchanged by reference (zero clones).
      const finiteSeconds = Float64Array.from(timed.schedule.seconds, (s) => (Number.isFinite(s) ? s : 2 * timeScale));
      const onceSettled = AutoMovieKinematicsTimeSetting.settle(staging, finiteSeconds);
      assert.equal(AutoMovieKinematicsTimeSetting.settle(onceSettled, finiteSeconds), onceSettled);
      // Restoring the original seconds after an edit reproduces the exact settled staging.
      assert.deepEqual(AutoMovieKinematicsTimeSetting.settle(staging, timed.schedule.seconds), settled);
    }

    // open skips reader discovery when staging.end is undefined and preserves edit/restore parity.
    const baseStaging = acceptStaged(readStaged(PERSON_LIFTS_STAGING));
    const openEnded = { ...baseStaging, staging: { ...baseStaging.staging, end: undefined } };
    const openedNoEnd = AutoMovieKinematicsTimeSetting.open(openEnded);
    assert.deepEqual(openedNoEnd.readers, []);
    const openedWithEnd = AutoMovieKinematicsTimeSetting.open(baseStaging);
    assert.deepEqual(AutoMovieKinematicsTimeSetting.open(openEnded), openedNoEnd);
    assert.deepEqual(AutoMovieKinematicsTimeSetting.open(baseStaging), openedWithEnd);
  });

  test("set bounds solveTimes/findReads/readHolders work counts, reuses prepared inputs across internal retiming, and preserves edit/restore parity", (): void => {
    const baseStaging = acceptStaged(readStaged(PERSON_LIFTS_STAGING));
    const reads = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging: baseStaging }));
    const run = (
      staging: typeof baseStaging,
      durations: readonly AutoMovieKinematicsTimeSetting.IAskedDuration[] = [],
    ) => {
      let solveCalls = 0;
      let findReadsCalls = 0;
      let readHoldersCalls = 0;
      const base = bindPasses();
      const passes: ReturnType<typeof bindPasses> = {
        ...base,
        solveTimes: (unit, props) => {
          ++solveCalls;
          return base.solveTimes(unit, props);
        },
        findReads: (unit, props) => {
          ++findReadsCalls;
          return base.findReads(unit, props);
        },
        readHolders: (props) => {
          ++readHoldersCalls;
          return base.readHolders(props);
        },
      };
      const timed = acceptStaged(AutoMovieKinematicsTimeSetting.set({
        passes,
        staging,
        reads,
        ways: [],
        state: { durations, limits: new Map(), wanted: [] },
      }));
      return { timed, solveCalls, findReadsCalls, readHoldersCalls };
    };

    const fresh = run(baseStaging);
    assert.equal(fresh.solveCalls, 1);
    assert.equal(fresh.findReadsCalls, 0);
    assert.equal(fresh.readHoldersCalls, 1);

    // Edit state duration bound, then restore original state and verify exact parity with fresh.
    const edited = run(baseStaging, [{
      statement: 0,
      found: 1,
      bound: { from: 0, to: 1, least: fresh.timed.schedule.seconds[1]! + 0.5, most: Infinity, prefers: null, statement: null, limit: null },
    }]);
    assert.ok(edited.timed.schedule.seconds[1]! >= fresh.timed.schedule.seconds[1]! + 0.5 - 1e-9);
    const restored = run(baseStaging);
    assert.deepEqual(restored.timed.schedule.seconds, fresh.timed.schedule.seconds);
    assert.deepEqual(restored.timed.schedule.phases, fresh.timed.schedule.phases);
    assert.equal(restored.solveCalls, 1);
    assert.equal(restored.findReadsCalls, 0);
  });
});
