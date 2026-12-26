import type { IAutoMovieResolvedFrame, IAutoMovieResolvedPieces } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { lineCurve } from "../curve-writing/lineCurve";
import { standCurve } from "../curve-writing/standCurve";
import { GROUND_RIG } from "../test/GROUND_RIG";
import { relateBodies } from "../test/relateBodies";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { listMovementParts } from "./listMovementParts";

describe("Pieces needed to check support", (): void => {
  test("one selection covers each body, its holders and all intervals in either order", (): void => {
    const counts = [];
    for (const count of [4, 8]) for (const held of [false, true]) for (const reverse of [false, true]) {
      const frame = (body: number): IAutoMovieResolvedFrame => ({
        type: "fixed", body, link: 0, site: -1, transform: TRIAL_ORIGIN,
      });
      const { staging } = relateBodies({
        bodies: ["base", "carried", "elsewhere"].map((id) => ({ id, rig: GROUND_RIG })),
        end: count, relations: held ? [{ id: "stands", a: frame(0), b: frame(1), lead: 1 }] : [],
      });
      let bodies = 0;
      let intervals = 0;
      const pieces: IAutoMovieResolvedPieces[] = [];
      const indices = Array.from({ length: count }, (_, i) => i);
      for (const i of indices) for (const body of [0, 1, 2]) {
        const interval = { start: i, end: i + 1 };
        const x = body === 0 ? Math.floor(i / 2) : 0;
        const moves = body === 0 && i % 2 === 1;
        const place = body === 2
          ? standCurve("place", [0, 0, 0], { start: i + 0.5, end: i + 1 })
          : lineCurve("place", i, i + 1, [x, 0, 0], [moves ? x + 1 : x, 0, 0]);
        pieces.push({
          get body() { ++bodies; return body; },
          get interval() { ++intervals; return interval; },
          place, holder: held && body === 1 ? 0 : -1,
          attitude: standCurve("attitude", [0, 0, 0, 1], interval),
          coordinates: [], still: new Float64Array(0),
        });
      }
      if (reverse) pieces.reverse();
      const parts = listMovementParts(staging, pieces, Int32Array.of(1), [], { start: 0, end: count });
      assert.deepEqual(parts, indices.map((start) => ({ start, end: start + 1, still: !held || start % 2 === 0 })));
      counts.push({ count, held, reverse, bodies, intervals, rows: pieces.length, selected: held ? count * 2 : count });
    }
    assert.ok(counts.every(({ bodies, intervals, rows, selected }) =>
      bodies <= rows && intervals <= selected), JSON.stringify(counts));
  });

  test("a partial phase preserves external, repeated and parted knots even at a shared boundary", (): void => {
    const { staging } = relateBodies({ bodies: [{ rig: GROUND_RIG }], end: 4, relations: [] });
    const interval = { start: 0, end: 4 };
    const attitude = standCurve("attitude", [0, 0, 0, 1], interval);
    const piece: IAutoMovieResolvedPieces = {
      body: 0, holder: -1, interval, place: standCurve("place", [0, 0, 0], interval),
      attitude, coordinates: [], still: new Float64Array(0),
      parted: [{ link: 0, attitude, place: lineCurve("place", 1.5, 2, [0, 0, 0], [1, 0, 0]) }],
    };
    const extra = {
      ...standCurve("scalar", [0], { start: 0, end: 1 }),
      repeats: { count: 4, rise: Float64Array.of(0) },
    };
    assert.deepEqual(listMovementParts(staging, [piece], Int32Array.of(0), [extra], { start: 1, end: 3.5 }), [
      { start: 1, end: 1.5, still: true }, { start: 1.5, end: 2, still: false },
      { start: 2, end: 3, still: true }, { start: 3, end: 3.5, still: true },
    ]);
  });
});
