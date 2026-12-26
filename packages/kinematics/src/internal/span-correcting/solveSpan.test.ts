import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSpan,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { standCurve } from "../curve-writing/standCurve";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { timeStaging } from "../test/trial/timeStaging";
import type { ISolvedKnot } from "./ISolvedKnot";
import type { ISpanWork } from "./ISpanWork";
import { solveSpan } from "./solveSpan";

function makeFixture(): { readonly timed: ITimed; readonly movement: IMovement } {
  const rigA = createBlockRig({ id: "a", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
  const rigB = createBlockRig({ id: "b", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
  const timed: ITimed = timeStaging({
    ...TRIAL_SETTING,
    id: "solve-span-guard",
    end: atMoment("end"),
    bodies: [
      placeBody("a", rigA, { place: TRIAL_ORIGIN }),
      placeBody("b", rigB, { place: { ...TRIAL_ORIGIN, position: { x: 5, y: 0, z: 0 } } }),
    ],
    statements: [momentAt("begin", 0), momentAt("end", 2)],
  });
  const life = { start: 0, end: 2 };
  const pieces: readonly IAutoMovieResolvedPieces[] = [0, 1].map((body) => ({
    body,
    interval: life,
    holder: -1,
    place: standCurve("place", [body === 0 ? 0 : 5, 0, 0], life),
    attitude: standCurve("attitude", [0, 0, 0, 1], life),
    coordinates: [],
    still: new Float64Array(0),
  }));
  const movement: IMovement = {
    stated: pieces,
    pieces,
    added: {
      statements: [],
      seconds: timed.schedule.seconds,
      below: [],
      follows: [],
      pieces: [],
      parts: [],
      tolerances: [],
      frames: [],
      findings: [],
    },
    led: [],
    taken: [],
    corrections: [],
    runs: [],
    raised: [],
    moved: [],
    masses: [],
    outside: { bodies: [], influences: { forces: [], pushes: [] }, loads: [] },
    slips: [],
  };
  return { timed, movement };
}

function makeCachedWork(seconds: readonly number[], getterCounter: { reads: number }): ISpanWork {
  const span: IAutoMovieResolvedSpan = {
    interval: { start: 0, end: 2 },
    violated: { start: 0, end: 2 },
    violations: new Int32Array(0),
    statements: new Int32Array(0),
    worst: 1,
    seconds: Float64Array.from(seconds),
    price: 1,
    unknowns: [{ body: 0, root: true, coordinates: new Int32Array(0) }],
  };
  const knots: ISolvedKnot[] = seconds.map((t) => {
    const knot: ISolvedKnot = {
      second: t,
      pose: {
        bodies: [
          {
            body: 0,
            root: TRIAL_ORIGIN,
            values: new Float64Array(0),
            velocity: { linear: { x: 0, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 0 } },
            rates: new Float64Array(0),
          },
        ],
      },
      asked: [],
      parts: [],
    };
    Object.defineProperty(knot, "second", {
      enumerable: true,
      get: () => {
        ++getterCounter.reads;
        return t;
      },
    });
    return knot;
  });
  return {
    span,
    between: [],
    knots,
    corrections: [],
    swings: [],
    findings: [],
    halved: [],
    under: [],
  };
}

describe("solveSpan knot-reuse and O(N) lookup guards", (): void => {
  test("indexes cached knots in O(N) across 32 vs 64 seconds and ignores unrelated body corrections", (): void => {
    const { timed, movement } = makeFixture();
    const runCount = (n: number): number => {
      const seconds: number[] = Array.from({ length: n }, (_, i) => (2 * i) / (n - 1));
      const counter = { reads: 0 };
      const work: ISpanWork = makeCachedWork(seconds, counter);
      // Add an unrelated correction on body 1: body 0's span must still hit `isSame === true` with 0 re-solves!
      const unrelatedCorr: IAutoMovieResolvedPieces = {
        body: 1,
        interval: { start: 0, end: 2 },
        holder: -1,
        place: standCurve("place", [0.1, 0, 0], { start: 0, end: 2 }),
        attitude: null,
        coordinates: [],
        still: new Float64Array(0),
      };
      const res = solveSpan(
        timed,
        { ...movement, corrections: [unrelatedCorr] },
        work,
        [],
      );
      assert.equal(res.success, true);
      assert.equal(res.value.under?.length, 0, "unrelated body 1 correction must not enter body 0's under list");
      assert.equal(res.value.knots.length, n);
      return counter.reads;
    };

    const reads32: number = runCount(32);
    const reads64: number = runCount(64);
    assert.ok(reads32 > 0);
    // Linear O(N) Map lookup: 64 cached knots must take <= 2x + constant reads of 32 (never O(N^2) ~4x!).
    assert.ok(
      reads64 <= 2 * reads32 + 16,
      `known knot lookup regressed to O(N^2): reads(32)=${reads32}, reads(64)=${reads64}`,
    );
  });
});
