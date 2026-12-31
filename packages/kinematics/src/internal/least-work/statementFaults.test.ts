import type { IAutoMovieResolvedPieces } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { AutoMovieKinematicsStatementReads } from "../../services/AutoMovieKinematicsStatementReads";
import { acceptStaged } from "../test/acceptStaged";
import { cutStaged } from "../test/cutStaged";
import { playStated } from "../test/playStated";
import { viewPieces } from "../motion-measuring/viewPieces";
import { stateBodies } from "../test/stateBodies";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { sampleStatement } from "./sampleStatement";
import { searchFaults } from "./searchFaults";
import { statementFaults } from "./statementFaults";

test("one pose and the cubic extrema settle a translation inside a fixed window", () => {
  const interval = { start: 0, end: 2 };
  const ask = (speed: number, turn: number, free: boolean = false) => {
    const { staging, motion, schedule, numberOf } = playStated({
      end: 2,
      bodies: [{
        id: "cart", rig: createBlockRig({ id: "cart", mass: 1, half: { x: 0.2, y: 0.1, z: 0.3 }, sites: [] }),
        place: [[0, speed, -speed / 2, 0], 0, 0], attitude: [0, [0, turn, 0, 0], 0, 1],
      }],
      statements: [{
        type: "goal", id: "travel", when: spanOf(atMoment("start"), atMoment("last")),
        aim: {
          type: "frame", frame: onBody("cart"), in: TRIAL_WORLD,
          hold: { x: { type: "bounded", most: 1 }, ...(free && { turnY: { type: "open" as const } }) },
        },
      }],
    });
    let poses = 0;
    const pieces = viewPieces(staging, motion).map((one) => ({
      ...one, get still() { ++poses; return one.still; },
    }));
    const result = statementFaults({
      staging, schedule, pieces, interval, last: null, masses: [], clearances: [], wanted: [],
      reads: acceptStaged(AutoMovieKinematicsStatementReads.find({ staging })),
    }, numberOf("travel"), null, interval);
    assert.equal(result.missing, null);
    return { poses, faults: result.faults };
  };
  assert.deepEqual(ask(1.5, 0), { poses: 1, faults: [] });
  const peak = ask(3, 0);
  assert.equal(peak.faults[0]?.worst, 1);
  assert.equal(peak.faults[0]?.remains.value, 0.5);
  // The place 3t - 1.5t² passes 1 from 0.42 to 1.58 s. The cubic settles the time beside it, so fewer
  // poses are read than the 61 at the ends of the 60 steps of 1/30 s.
  assert.ok(peak.poses > 1 && peak.poses < 61, `${peak.poses} poses`);
  // With the default hold the same turn exceeds 0.1 degrees and peaks
  // at twice the angle whose tangent is 0.02.
  const fixed = ask(1.5, 0.01);
  assert.ok(fixed.poses > 1);
  assert.equal(fixed.faults.length, 1);
  assert.equal(fixed.faults[0]!.worst, 2);
  assert.equal(fixed.faults[0]!.remains.unit, "deg");
  assert.ok(Math.abs(fixed.faults[0]!.remains.value) > 2.29);
  const turning = ask(1.5, 0.01, true);
  assert.equal(turning.faults.length, 0);
  assert.ok(turning.poses > 1);
  assert.deepEqual(ask(1.5, 0, true), { poses: 1, faults: [] });
});

test("statement sampling prepares a kept pose once across cuts and verdict changes", (): void => {
  const interval = { start: 0.5, end: 1 };
  const trials = [];
  for (const anchor of [null, 0, 0.003, "missing", 0] as const) {
    const kept = { type: "kept", at: atMoment("start") } as const;
    const { staging, numbers } = stateBodies({
      bodies: [{ rig: createBlockRig({ id: "cart", mass: 1, half: { x: 0.2, y: 0.1, z: 0.3 }, sites: [] }) }],
      instants: { start: 0, moving: interval.start, last: interval.end },
      statements: [{
        type: "relation", id: "pin", meet: "frames", a: TRIAL_WORLD, b: onBody("cart"),
        during: spanOf(atMoment("moving"), atMoment("last")),
        hold: anchor === null ? {} : { x: kept, y: kept },
      }],
    });
    const number = numbers.get("pin")!;
    const reads = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging }));
    const work = { lists: 0, moments: 0, kept: 0, current: 0 };
    const piece = (start: number, end: number, x: number, speed: number): IAutoMovieResolvedPieces => {
      const times = Float64Array.of(start, end);
      const still = new Float64Array();
      const w = start === 0 && anchor === "missing" ? 0 : 1;
      return {
        body: 0, holder: -1, interval: { start, end }, coordinates: [],
        get still() {
          if (start === 0) ++work.kept;
          else ++work.current;
          return still;
        },
        place: { kind: "place", width: 3, times, coefficients: Float64Array.of(x, speed, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0) },
        attitude: { kind: "attitude", width: 4, times, coefficients: Float64Array.from([0, 0, 0, w].flatMap((value) => [value, 0, 0, 0])) },
      };
    };
    const props: AutoMovieKinematicsBaseChecking.IProps = {
      staging, schedule: cutStaged(staging, 1), interval, last: null, masses: [], clearances: [], wanted: [],
      reads: {
        ...reads,
        statements: reads.statements.map((one, index) => index !== number ? one : {
          ...one,
          get ends() { ++work.lists; return one.ends; },
          get values() { ++work.moments; return one.values; },
        }),
      },
      pieces: [
        piece(0, 0.5, typeof anchor === "number" ? anchor : 0, 0),
        piece(0.5, 0.75, 0, 0.01),
        piece(0.75, 1, -0.0025, 0.01),
      ],
    };
    const found = statementFaults(props, number, null, interval);
    const once = { ...work };
    const fresh = searchFaults({
      parts: [{ start: 0.5, end: 0.75, still: false }, { start: 0.75, end: 1, still: false }],
      side: "right", held: true, time: staging.staging.tolerance.time,
      read: (second, side) => sampleStatement(props, { number, wanted: null, bounds: new Map(), rolled: null }, second, side),
    });
    assert.deepEqual(found, fresh);
    assert.equal(once.current, work.current - once.current, JSON.stringify({ anchor, once, work }));
    trials.push({
      anchor, ...once, freshKept: work.kept - once.kept, tolerance: staging.staging.tolerance.distance,
      missing: found.missing, faults: found.faults.map(({ worst, remains }) => [worst, remains.value] as const),
    });
  }
  const details = JSON.stringify(trials);
  for (const { anchor, missing, faults, current, tolerance } of trials) {
    if (anchor === "missing") {
      assert.equal(missing, "The curve of its attitude passes 0. cart has no place at 0 s.", details);
      assert.deepEqual(faults, [], details);
      continue;
    }
    assert.equal(missing, null, details);
    // The positive approach comes inside a 1 mm band about 3 mm before the cut.
    // The negative position on its right then opens a second fault.
    assert.deepEqual(faults.map(([second]) => second), anchor === 0.003 ? [0.5, 0.75] : [0.75], details);
    assert.ok(Math.abs(faults.at(-1)![1] - (anchor === 0.003 ? -0.0055 : 0.0025)) <= tolerance, details);
    assert.ok(current > 2, details);
  }
  assert.ok(trials.every(({ anchor, lists, moments, kept }) =>
    lists === 1 && moments === 1 && kept === (anchor === null ? 0 : 1)), details);
});
