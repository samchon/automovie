import type {
  IAutoMoviePreparationHost,
  IAutoMovieRig,
  IAutoMovieStaging,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { PERSON_LIFTS_STAGING } from "../internal/test/PERSON_LIFTS_STAGING";
import { acceptStaged } from "../internal/test/acceptStaged";
import { bindPasses } from "../internal/test/bindPasses";
import { readStaged } from "../internal/test/readStaged";
import { AutoMovieKinematicsMovementJoining } from "./AutoMovieKinematicsMovementJoining";
import { AutoMovieKinematicsMovementWriting } from "./AutoMovieKinematicsMovementWriting";
import { AutoMovieKinematicsStatementReads } from "./AutoMovieKinematicsStatementReads";
import { AutoMovieKinematicsStepPlaying } from "./AutoMovieKinematicsStepPlaying";
import { AutoMovieKinematicsTimeSetting } from "./AutoMovieKinematicsTimeSetting";

describe("AutoMovieKinematicsStepPlaying", (): void => {
  test("tell, untested, move, finish, and play execute cleanly across unrelated rigs and scales", (): void => {
    const passes = bindPasses();

    // 1. tell invokes work and reports begin/end progress events to the host hook.
    const events: IAutoMoviePreparationHost.IEvent[] = [];
    const value = AutoMovieKinematicsStepPlaying.tell(
      "stage-1",
      "demo-part",
      { path: ["s1"], passes: [] },
      () => 42,
      { __automovieMotionProgress: (progress) => events.push(progress) },
    );
    assert.equal(value, 42);
    assert.equal(events.length, 2);
    assert.ok(events[0]!.type === "statement");
    assert.equal(events[0]!.staging, "stage-1");
    assert.equal(events[0]!.part, "demo-part");

    // 2. play, move, finish, and untested across unrelated rigs (person, excavator, custom scaled rig).
    const customRig: IAutoMovieRig = {
      type: "rig",
      id: "scaled-arm",
      links: [
        { id: "base", mass: null, solids: [] },
        { id: "arm", mass: null, solids: [] },
      ],
      joints: [{
        id: "j1",
        parent: "base",
        child: "arm",
        frame: { position: { x: 10, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        motion: {
          type: "axes",
          axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -90, most: 90 }, rest: 0 }],
        },
      }],
    };
    const customStaging: IAutoMovieStaging = {
      type: "staging",
      id: "custom-step",
      tolerance: { distance: 1e-2, angle: 0.1, time: 1e-3 },
      gravity: { x: 0, y: -9.81, z: 0 },
      clearance: null,
      end: { type: "instant", id: "end" },
      bodies: [{ id: "arm", rig: customRig, start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } } }],
      statements: [
        { type: "instant", id: "start", at: { type: "second", second: 0 } },
        { type: "instant", id: "end", at: { type: "second", second: 2 } },
        {
          type: "keys",
          id: "bend",
          body: "arm",
          pace: { type: "keyed" },
          keys: [{ at: { type: "instant", id: "end" }, values: [{ of: "j1", axis: "turn", value: 30 }] }],
        },
      ],
    };

    const simple = (base: IAutoMovieStaging): IAutoMovieStaging => ({
      ...base,
      end: { type: "instant", id: "last" },
      statements: [
        { type: "instant", id: "start", at: { type: "second", second: 0 } },
        { type: "instant", id: "last", at: { type: "second", second: 2 } },
      ],
    });

    for (const declared of [simple(PERSON_LIFTS_STAGING), simple(EXCAVATOR_DIGS_STAGING), customStaging]) {
      const staging = acceptStaged(readStaged(declared));
      const reads = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging }));
      const timed = acceptStaged(AutoMovieKinematicsTimeSetting.set({
        passes,
        staging,
        reads,
        ways: [],
        state: { durations: [], limits: new Map(), wanted: [] },
      }));
      const emptyState: AutoMovieKinematicsStepPlaying.IPassState = {
        durations: [],
        limits: new Map(),
        wanted: [],
        counts: new Map(),
      };

      // play produces a full movement.
      const played = AutoMovieKinematicsStepPlaying.play(timed, emptyState, null, null);
      assert.equal(played.type, "played");
      assert.ok(played.movement.pieces.length >= staging.bodies.length);

      // move composes stated pieces cleanly.
      const stated = AutoMovieKinematicsMovementWriting.stand(passes, staging, timed.schedule.seconds);
      const moved = acceptStaged(AutoMovieKinematicsStepPlaying.move(timed, {
        stated,
        led: [],
        taken: [],
        added: AutoMovieKinematicsMovementJoining.EMPTY_LAYER,
        corrections: [],
        raised: [],
        moved: [],
        masses: [],
        runs: [],
        outside: AutoMovieKinematicsMovementJoining.EMPTY_OUTSIDE,
      }));
      assert.equal(moved.pieces.length, staging.bodies.length);

      // finish cuts only the chosen body at second 1 while keeping others through second 2.
      const cut = AutoMovieKinematicsStepPlaying.finish(moved, new Set<number>([0]), 1);
      const body0 = cut.pieces.filter((p) => p.body === 0);
      assert.ok(body0.every((p) => p.interval.end <= 1 + 1e-12));

      // untested builds a report marking statements untested against the written motion.
      const motion = acceptStaged(AutoMovieKinematicsMovementWriting.write(timed, played.movement, { name: "out", loose: [] }));
      const report = AutoMovieKinematicsStepPlaying.untested(staging, motion);
      assert.equal(report.staging, staging.staging.id);
      assert.ok(report.statements.every((s) => s.answers.every((a) => a.outcome.type === "untested")));
    }
  });
});
