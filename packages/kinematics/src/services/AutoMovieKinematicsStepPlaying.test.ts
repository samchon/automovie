import type {
  IAutoMoviePreparationHost,
  IAutoMovieResolvedPieces,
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
import { AutoMovieKinematicsWayLaying } from "./AutoMovieKinematicsWayLaying";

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

    // 1b. Omitting host never reads ambient globalThis.__automovieMotionProgress.
    const previous = Object.getOwnPropertyDescriptor(
      globalThis,
      "__automovieMotionProgress",
    );
    let ambientReads: number = 0;
    Object.defineProperty(globalThis, "__automovieMotionProgress", {
      configurable: true,
      get() {
        ambientReads += 1;
        return () => undefined;
      },
    });
    try {
      const plain = AutoMovieKinematicsStepPlaying.tell(
        "stage-1",
        "demo-part",
        null,
        () => 99,
      );
      assert.equal(plain, 99);
      assert.equal(ambientReads, 0);
    } finally {
      if (previous === undefined)
        delete (globalThis as Record<string, unknown>).__automovieMotionProgress;
      else
        Object.defineProperty(globalThis, "__automovieMotionProgress", previous);
    }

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
      assert.ok(body0.length > 0);
      assert.ok(body0.every((p) => p.interval.end <= 1 + 1e-12));

      // untested builds a report marking statements untested against the written motion.
      const motion = acceptStaged(AutoMovieKinematicsMovementWriting.write(timed, played.movement, { name: "out", loose: [] }));
      const report = AutoMovieKinematicsStepPlaying.untested(staging, motion);
      assert.equal(report.staging, staging.staging.id);
      for (const asked of [[], ["comfort"], ["corrections"], ["comfort", "corrections"], []] as const) {
        const next = AutoMovieKinematicsStepPlaying.untested({
          ...staging, staging: { ...staging.staging, report: asked },
        }, motion);
        assert.deepEqual(next.asked, asked);
        assert.equal(next.motion, motion.digest);
        assert.equal(next.statements.length, staging.statements.length);
        assert.deepEqual(next.statements, report.statements);
        assert.deepEqual(next.comfort, asked.some((part) => part === "comfort") ? [] : null);
        assert.deepEqual(next.corrections, asked.some((part) => part === "corrections") ? [] : null);
      }
      assert.ok(report.statements.every((s) => s.answers.every((a) => a.outcome.type === "untested")));
    }
  });
});

describe("The movement that is finished at a second", (): void => {
  /** One coordinate that rises by a metre each second. */
  const pieces = (body: number, start: number, end: number): IAutoMovieResolvedPieces => ({
    body, interval: { start, end }, holder: -1, place: null, attitude: null, still: Float64Array.of(start),
    coordinates: [{ kind: "scalar", width: 1, times: Float64Array.of(start, end), coefficients: Float64Array.of(start, 1, 0, 0) }],
  });
  const all: readonly IAutoMovieResolvedPieces[] = [pieces(0, 0, 1), pieces(0, 1, 3), pieces(0, 3, 4), pieces(1, 0, 4)];
  const mass = { phase: 0, mass: 1, centre: { kind: "place", width: 3, times: Float64Array.of(0, 4), coefficients: new Float64Array(12) }, load: null } as const;
  const movement: AutoMovieKinematicsStepPlaying.IMovement = {
    stated: all, corrections: all, raised: all, moved: [], pieces: all, led: [{ body: 0, interval: { start: 0, end: 4 } }, { body: 1, interval: { start: 0, end: 4 } }],
    masses: [{ ...mass, bodies: Int32Array.of(0, 1), interval: { start: 1, end: 4 } }, { ...mass, bodies: Int32Array.of(1), interval: { start: 0, end: 4 } }],
    added: { statements: [], seconds: new Float64Array(0), below: [], follows: [], pieces: [], parts: [], tolerances: [], frames: [], findings: [] },
    taken: [{ body: 0, coordinate: 0, second: 1 }, { body: 0, coordinate: 0, second: 3 }, { body: 1, coordinate: 0, second: 3 }], slips: [], runs: [], outside: AutoMovieKinematicsMovementJoining.EMPTY_OUTSIDE,
  };

  test("each layer of the bodies ends there without another value, and the others go on", (): void => {
    // Empty body set returns the movement directly by reference with zero layer allocations.
    assert.equal(AutoMovieKinematicsStepPlaying.finish(movement, new Set(), 2), movement);
    assert.equal(AutoMovieKinematicsStepPlaying.finish(movement, new Set([0]), 5), movement);
    assert.equal(AutoMovieKinematicsStepPlaying.finish(movement, new Set([2]), 2), movement);
    const finished = AutoMovieKinematicsStepPlaying.finish(movement, new Set([0]), 2);
    assert.equal(finished.stated, finished.pieces);
    assert.equal(finished.corrections, finished.pieces);
    assert.equal(finished.raised, finished.pieces);
    for (const layer of [finished.stated, finished.corrections, finished.raised, finished.pieces]) {
      assert.deepEqual(layer.map(({ body, interval }) => [body, interval.start, interval.end]), [[0, 0, 1], [0, 1, 2], [1, 0, 4]]);
      // Unchanged intervals preserve exact piece references instead of copying curves.
      assert.equal(layer[0], all[0]);
      assert.equal(layer[2], all[3]);
      assert.deepEqual(layer[1]!.coordinates[0]!.coefficients, Float64Array.of(1, 1, 0, 0));
    }
    assert.deepEqual(finished.led.map(({ interval }) => interval.end), [2, 4]);
    assert.deepEqual(finished.masses.map(({ interval }) => interval.end), [2, 4]);
    assert.deepEqual(finished.taken, [movement.taken[0], movement.taken[2]]);
    assert.equal(finished.added, movement.added);
  });

  test("a leg without length keeps nothing of them", (): void => {
    const finished = AutoMovieKinematicsStepPlaying.finish(movement, new Set([0]), 0);
    for (const layer of [finished.stated, finished.corrections, finished.raised, finished.pieces]) {
      assert.equal(layer.length, 1);
      assert.equal(layer[0], all[3]);
    }
    assert.deepEqual(finished.led, [movement.led[1]]);
    assert.deepEqual(finished.masses, [movement.masses[1]]);
    assert.deepEqual(finished.taken, [movement.taken[2]]);
  });

  test("ways projects declared spatial paths into world coordinates and skips non-spatial statements", (): void => {
    const passes = bindPasses();
    const rig: IAutoMovieRig = {
      type: "rig",
      id: "carrier",
      links: [{ id: "base", mass: null, solids: [] }],
      joints: [],
    };
    const declared: IAutoMovieStaging = {
      type: "staging",
      id: "ways-world",
      tolerance: { distance: 1e-3, angle: 0.1, time: 1e-3 },
      gravity: { x: 0, y: -9.81, z: 0 },
      clearance: null,
      end: { type: "instant", id: "end" },
      bodies: [{
        id: "mover",
        rig,
        start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
      }],
      statements: [
        { type: "instant", id: "start", at: { type: "second", second: 0 } },
        { type: "instant", id: "end", at: { type: "second", second: 2 } },
        {
          type: "path",
          id: "glide",
          during: { type: "interval", from: { type: "instant", id: "start" }, to: { type: "instant", id: "end" } },
          pace: { type: "keyed" },
          course: {
            type: "points",
            frame: { type: "body", body: "mover" },
            in: { type: "world" },
            points: [
              { at: { type: "instant", id: "start" }, place: { x: 0, y: 0, z: 0 } },
              { at: { type: "instant", id: "end" }, place: { x: 2, y: 0, z: 0 } },
            ],
            attitude: { type: "free" },
          },
        },
      ],
    };
    const staging = acceptStaged(readStaged(declared));
    const reads = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging }));
    const ways = acceptStaged(AutoMovieKinematicsWayLaying.lay({ passes, staging, reads }));
    const timed = acceptStaged(AutoMovieKinematicsTimeSetting.set({
      passes,
      staging,
      reads,
      ways,
      state: { durations: [], limits: new Map(), wanted: [] },
    }));
    const played = AutoMovieKinematicsStepPlaying.play(
      timed,
      { durations: [], limits: new Map(), wanted: [], counts: new Map() },
      null,
      null,
    );
    assert.equal(played.type, "played");
    const projected = acceptStaged(AutoMovieKinematicsStepPlaying.ways(timed, played.movement));
    assert.equal(projected.length, 1);
    assert.equal(projected[0]!.statement, 2);

    // Incremental move() with `made` preserves unchanged body pieces by reference and matches fresh bit-for-bit across edit/revert.
    const stated = AutoMovieKinematicsMovementWriting.stand(passes, staging, timed.schedule.seconds);
    const baseInput = {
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
    };
    const coldMoved = acceptStaged(AutoMovieKinematicsStepPlaying.move(timed, baseInput));
    const reusedMoved = acceptStaged(AutoMovieKinematicsStepPlaying.move(timed, { ...baseInput, made: coldMoved.made }));
    assert.deepEqual(reusedMoved.pieces, coldMoved.pieces);
    assert.equal(reusedMoved.pieces[0], coldMoved.pieces[0]);
  });
});
