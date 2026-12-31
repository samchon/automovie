import type { IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { PERSON_LIFTS_STAGING } from "../internal/test/PERSON_LIFTS_STAGING";
import { acceptStaged } from "../internal/test/acceptStaged";
import { bindPasses } from "../internal/test/bindPasses";
import { readStaged } from "../internal/test/readStaged";
import { TRIAL_ORIGIN } from "../internal/test/trial/TRIAL_ORIGIN";
import { AutoMovieKinematicsMovementWriting } from "./AutoMovieKinematicsMovementWriting";
import { AutoMovieKinematicsStatementReads } from "./AutoMovieKinematicsStatementReads";
import { AutoMovieKinematicsTimeSetting } from "./AutoMovieKinematicsTimeSetting";
import { AutoMovieKinematicsTouchFinding } from "./AutoMovieKinematicsTouchFinding";

describe("AutoMovieKinematicsTouchFinding", (): void => {
  test("a moved moment keeps the preceding contacts in order and reopens their later releases", (): void => {
    const on = (body: number) => ({ type: "fixed" as const, body, link: 0, site: -1, transform: TRIAL_ORIGIN });
    const touch = (second: number, until: number | null, moment: string | null = null): AutoMovieKinematicsTouchFinding.IFoundTouch =>
      ({ meeting: "meets", second, until, moment, a: on(0), b: on(1) });
    const early = touch(1, null);
    const crossing = touch(1.5, 2.5);
    const boundary = touch(2, 2);
    const late = touch(3, 3.5);
    const goal = touch(3, null, "hits");
    const touches = [early, crossing, boundary, late, goal];
    const keep = (from: number, to: number) => AutoMovieKinematicsTouchFinding.keep({
      touches, before: Float64Array.of(0, 4, from, 9), after: Float64Array.of(0, 4, to), count: 3, tolerance: 0.001,
    });
    let visits = 0;
    Object.defineProperty(touches, 0, { get() { ++visits; return early; } });
    for (const to of [2, 2.0005, 1.9995]) assert.equal(keep(2, to), touches);
    assert.equal(visits, 0);
    assert.equal(keep(5, 6), touches);
    assert.equal(visits, 1);
    for (const [from, to] of [[2, 2.5], [2.5, 2], [2, 6]] as const) {
      const kept = keep(from, to);
      assert.deepEqual(kept, [early, { ...crossing, until: null }, boundary, goal]);
      assert.equal(kept[0], early);
      assert.equal(kept[2], boundary);
      assert.equal(kept[3], goal);
      assert.equal(crossing.until, 2.5);
    }
  });

  test("count, keep, drop, lay, and find behave deterministically across unrelated stagings and time scales", (): void => {
    const passes = bindPasses();
    const emptyLeg = {
      second: -Infinity,
      by: null,
      decided: [],
      passed: new Map<string, number>(),
      curved: new Map<string, number>(),
      locks: [],
    };

    const fixed = (body: number) => ({
      type: "fixed" as const,
      body,
      link: 0,
      site: -1,
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    });

    for (const timeScale of [0.1, 10]) {
      const touchA: AutoMovieKinematicsTouchFinding.IFoundTouch = {
        meeting: "meet-1",
        moment: null,
        second: 1.5 * timeScale,
        until: 2.5 * timeScale,
        a: fixed(0),
        b: fixed(1),
      };
      const touchB: AutoMovieKinematicsTouchFinding.IFoundTouch = {
        meeting: "meet-1",
        moment: "m-2",
        second: 3 * timeScale,
        until: 4 * timeScale,
        a: fixed(0),
        b: fixed(1),
      };

      // count increments and decrements rounds without dropping below 0.
      const c1 = AutoMovieKinematicsTouchFinding.count(new Map(), [touchA], 1);
      assert.equal(AutoMovieKinematicsTouchFinding.count(c1, [], 1), c1);
      assert.equal(AutoMovieKinematicsTouchFinding.count(c1, [], -1), c1);
      const c2 = AutoMovieKinematicsTouchFinding.count(c1, [touchA], 1);
      assert.equal([...c2.values()][0], 2);
      const c0 = AutoMovieKinematicsTouchFinding.count(c1, [touchA, touchA], -1);
      assert.equal([...c0.values()][0], 0);

      // keep retains identical array when moments did not move beyond tolerance, and prunes later unanchored touches when a moment shifts.
      const before = Float64Array.of(0, 2 * timeScale, 4 * timeScale);
      const same = AutoMovieKinematicsTouchFinding.keep({
        touches: [touchA, touchB],
        before,
        after: before,
        count: 3,
        tolerance: 1e-3 * timeScale,
      });
      assert.equal(same.length, 2);

      const shifted = Float64Array.of(0, 1 * timeScale, 4 * timeScale);
      const pruned = AutoMovieKinematicsTouchFinding.keep({
        touches: [touchA, touchB],
        before,
        after: shifted,
        count: 3,
        tolerance: 1e-3 * timeScale,
      });
      // touchA (moment: null, second 1.5 > first moved 1.0) is dropped; touchB (moment: "m-2") stays with until cleared.
      assert.equal(pruned.length, 1);
      assert.equal(pruned[0]!.moment, "m-2");
      assert.equal(pruned[0]!.until, null);
    }

    // Test lay, drop, and find on unrelated stagings.
    for (const base of [PERSON_LIFTS_STAGING, EXCAVATOR_DIGS_STAGING]) {
      const declared: IAutoMovieStaging = {
        ...base,
        end: { type: "instant", id: "last" },
        statements: [
          { type: "instant", id: "start", at: { type: "second", second: 0 } },
          { type: "instant", id: "last", at: { type: "second", second: 2 } },
        ],
      };
      const staging = acceptStaged(readStaged(declared));
      const reads = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging }));

      // lay with no touches returns the same reading unchanged.
      const laid = acceptStaged(AutoMovieKinematicsTouchFinding.lay({ staging, reads, passes, leg: emptyLeg, touches: [] }));
      assert.equal(laid.staging, staging);
      assert.equal(laid.reads, reads);

      // drop filters durations/limits that reference synthetic touch moments/statements beyond declared counts.
      const extraMoment = staging.moments.length;
      const extraStmt = staging.statements.length;
      const keptBound = {
        statement: 0,
        bound: { from: 0, to: 1, least: 0, most: 2, prefers: null, statement: null, limit: null },
      };
      const touchBound = {
        statement: extraStmt,
        bound: { from: 0, to: extraMoment, least: 0, most: 1, prefers: null, statement: null, limit: null },
      };
      const dropped = AutoMovieKinematicsTouchFinding.drop(
        {
          durations: [keptBound, touchBound],
          limits: new Map([
            ["0/0", [keptBound, touchBound]],
            [`0/${extraMoment}`, [touchBound]],
          ]),
          wanted: [],
          counts: new Map([["k", 1]]),
        },
        staging,
      );
      assert.equal(dropped.durations.length, 1);
      assert.equal(dropped.limits.size, 1);
      assert.equal(dropped.limits.get("0/0")?.length, 1);
      assert.equal(dropped.counts.get("k"), 1);

      // find on an empty clearance list finds no new touches.
      const timed = acceptStaged(AutoMovieKinematicsTimeSetting.set({
        passes,
        staging,
        reads,
        ways: [],
        state: { durations: [], limits: new Map(), wanted: [] },
      }));
      const pieces = AutoMovieKinematicsMovementWriting.stand(passes, staging, timed.schedule.seconds);
      const found = AutoMovieKinematicsTouchFinding.find(timed, {
        pieces,
        measured: [],
        touches: [],
        counts: new Map(),
        begin: 0,
        ends: () => Float64Array.from(staging.bodies, () => 2),
        write: () => null,
      });
      assert.deepEqual(found, { fresh: [], next: null, open: [] });
    }
  });
});
