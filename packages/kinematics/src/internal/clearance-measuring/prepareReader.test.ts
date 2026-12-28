import type { IAutoMovieResolvedPieces, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import { viewPieces } from "../motion-measuring/viewPieces";
import { acceptStaged } from "../test/acceptStaged";
import { countTravels } from "../test/countTravels";
import { playStated } from "../test/playStated";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { spanOf } from "../test/trial/spanOf";
import { prepareMovementGround } from "./prepareMovementGround";
import { prepareReader } from "./prepareReader";
import { readerCuts } from "./readerCuts";

const block = (id: string) => createBlockRig({ id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });

/** Two boxes of which one passes the other, and which keep a wider gap in the second half. */
function pass(until?: string): AutoMovieKinematicsClearanceMeasuring.IMovement {
  const { motion, schedule, staging } = playStated({
    end: 2, clearance: { margin: 0.01 }, instants: until ? { half: 1, release: 1.5 } : { half: 1 },
    bodies: [{ id: "one", rig: block("one"), place: [[-0.5, 0.5], 0, 0.3] }, { id: "two", rig: block("two") }],
    statements: [{
      type: "meeting", id: "wider", during: spanOf(atMoment("half"), until ? atMoment(until) : null), a: { bodies: ["one"] }, b: { bodies: ["two"] }, law: { type: "clear", margin: 0.05 },
    }],
  });
  const prepared = acceptStaged(AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: staging.bodies.map(({ rig }) => rig) }));
  return { staging, schedule, prepared, pieces: viewPieces(staging, motion) };
}

test("one pair law serves both sides of a temporary meeting", (): void => {
  const { pairs } = prepareMovementGround(pass("release"));
  const stages = [0.5, 1.25, 1.75].map((second) => pairs.during(second, []));
  assert.deepEqual(stages.map(({ lawOf, units }) => {
    const law = lawOf(units[0]!, units[1]!);
    return law && typeof law !== "string" ? law.gap : null;
  }), [0.01, 0.05, 0.01]);
  assert.equal(new Set(stages).size, 2);
});

test("near readings share ranked pairs unless the requested gap rises", (): void => {
  const reader = prepareReader(pass()) as AutoMovieKinematicsClearanceMeasuring.IReader;
  const a = { body: 0, link: 0 };
  const b = { body: 1, link: 0 };
  const at = (second: number, gap?: number) => reader.at({
    second, side: "right", named: gap === undefined ? [] : [{ a: b, b: a, gap }],
  }).pairs[0]!;
  const readings = [at(1.1), at(1.2, 0.02), at(1.3, 0.07), at(1.2), at(0.9)];
  assert.deepEqual(readings.map(({ pair }) => pair.gap), [0.05, 0.05, 0.07, 0.05, 0.01]);
  assert.equal(new Set(readings).size, 3);
});

test("the way over a part of the time is prepared when a second of it is asked, and once", (): void => {
  const { movement, travels } = countTravels(pass(), 1);
  const reader = prepareReader(movement) as AutoMovieKinematicsClearanceMeasuring.IReader;
  assert.equal(reader.during({ start: 0, end: 2 }).length, 2);
  assert.ok(reader.seconds({ start: 0, end: 2 }).length > 0);
  assert.equal(travels(), 0);
  const gapAt = (second: number): number => reader.at({ second, side: "right", named: [] }).pairs[0]!.pair.gap;
  assert.deepEqual([0.8, 0.9, 0.95].map(gapAt), [0.01, 0.01, 0.01]);
  assert.equal(travels(), 1);
  assert.deepEqual([1.1, 1.2, 0.8].map(gapAt), [0.05, 0.05, 0.01]);
  assert.equal(travels(), 2);

  // Whoever asks only which pairs count when gets them without any way.
  const stages = prepareReader(movement, "stages");
  assert.deepEqual(stages.during({ start: 0, end: 2 }), reader.during({ start: 0, end: 2 }));
  assert.deepEqual(stages.seconds({ start: 0.5, end: 2 }), reader.seconds({ start: 0.5, end: 2 }));
  assert.equal(travels(), 2);
});

test("seconds in any order have the places of a reader that is asked for each one alone", (): void => {
  const movement = pass();
  const reader = prepareReader(movement) as AutoMovieKinematicsClearanceMeasuring.IReader;
  for (const second of [1.5, 0.2, 1, 0, 2, 0.9, 1.1])
    for (const side of ["left", "right"] as const) {
      const alone = prepareReader(movement) as AutoMovieKinematicsClearanceMeasuring.IReader;
      assert.deepEqual(reader.at({ second, side, named: [] }), alone.at({ second, side, named: [] }));
    }
});

test("C10: prepareReader indexes piece interval borders once across many time slices", (): void => {
  const base = pass("release");
  const sliceCount: number = 12;
  const pieces = Array.from({ length: sliceCount }, (_, i) => ({
    ...base.pieces[0]!,
    interval: { start: (i * 2) / sliceCount, end: ((i + 1) * 2) / sliceCount },
  }));
  const countIntervalReads = (mode?: "stages"): number => {
    let reads: number = 0;
    const counted = pieces.map((piece) => new Proxy(piece, {
      get(target, prop, receiver) {
        if (prop === "interval") ++reads;
        return Reflect.get(target, prop, receiver);
      },
    }));
    const reader = mode === undefined
      ? prepareReader({ ...base, pieces: counted })
      : prepareReader({ ...base, pieces: counted }, mode);
    assert.equal(reader.during({ start: 0, end: 2 }).length, 3);
    return reads;
  };
  const stagesReads: number = countIntervalReads("stages");
  const fullReads: number = countIntervalReads();
  // One pass to gather piece borders instead of scanning all pieces for every table time slice.
  assert.equal(fullReads - stagesReads, sliceCount);
});

test("C10: readerCuts skips curves outside the requested window and solves shared curves once", (): void => {
  const base = pass("release");
  const basePiece = base.pieces[0]!;
  let earlyReads: number = 0;
  let lateReads: number = 0;
  const makeCountedCurve = (start: number, end: number, onRead: () => void): IAutoMovieStagedCurve => {
    const raw: Float64Array = Float64Array.of(0, 1, -1, 0.25, 0, 0, 0, 0, 0, 0, 0, 0);
    return {
      kind: "place",
      width: 3,
      times: Float64Array.of(start, end),
      get coefficients(): Float64Array {
        onRead();
        return raw;
      },
    };
  };
  const sharedEarly = makeCountedCurve(0, 1, () => { ++earlyReads; });
  const lateOnly = makeCountedCurve(1, 2, () => { ++lateReads; });
  const pieces: readonly IAutoMovieResolvedPieces[] = [
    { ...basePiece, interval: { start: 0, end: 0.5 }, place: sharedEarly, attitude: null, coordinates: [] },
    { ...basePiece, interval: { start: 0.5, end: 1 }, place: sharedEarly, attitude: null, coordinates: [] },
    { ...basePiece, interval: { start: 1, end: 2 }, place: lateOnly, attitude: null, coordinates: [] },
  ];
  const laws = [{ start: 0, end: 1 }, { start: 1, end: 2 }];
  const cache = new Map();
  const earlyCuts = readerCuts(pieces, laws, { start: 0, end: 1 }, cache);
  assert.ok(earlyCuts.length >= 2);
  // Shared curve solved once across both [0, 0.5] and [0.5, 1] pieces; late curve outside [0, 1] untouched.
  assert.equal(lateReads, 0);
  const readsAfterEarly: number = earlyReads;
  assert.ok(readsAfterEarly >= 1);
  // Second query on [0, 1] with the same cache reads zero additional coefficients.
  readerCuts(pieces, laws, { start: 0, end: 1 }, cache);
  assert.equal(earlyReads, readsAfterEarly);
  // Positive control: widening the window to [0, 2] reads the late curve.
  readerCuts(pieces, laws, { start: 0, end: 2 }, cache);
  assert.ok(lateReads > 0);
});
