import type { IAutoMovieStaging, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { HORSE_TROTS_STAGING } from "../internal/test/HORSE_TROTS_STAGING";
import { PERSON_LIFTS_STAGING } from "../internal/test/PERSON_LIFTS_STAGING";
import { acceptStaged } from "../internal/test/acceptStaged";
import { bindPasses } from "../internal/test/bindPasses";
import { readStaged } from "../internal/test/readStaged";
import { stageSixLegged } from "../internal/test/stageSixLegged";
import { AutoMovieKinematicsStatementReads } from "./AutoMovieKinematicsStatementReads";
import { AutoMovieKinematicsTimeSetting } from "./AutoMovieKinematicsTimeSetting";

describe("AutoMovieKinematicsTimeSetting", (): void => {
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
    }
  });
});
