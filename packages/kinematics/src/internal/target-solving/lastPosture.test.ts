import type { IAutoMovieResolvedPart } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ISolvedKnot } from "../span-correcting/ISolvedKnot";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { lastPosture } from "./lastPosture";

test("recovers the latest solved value less additions in a single reverse pass with early exit", (): void => {
  const coordCount: number = 30;
  const knotCount: number = 200;
  const open: readonly IAutoMovieResolvedPart.IUnknown[] = [{
    body: 0,
    root: false,
    coordinates: Int32Array.from({ length: coordCount }, (_, i) => i),
  }];

  let askedReads: number = 0;
  const known: ISolvedKnot[] = [];
  for (let k: number = 0; k < knotCount; ++k) {
    const second: number = k * 0.05;
    const values: Float64Array = new Float64Array(coordCount);
    for (let c: number = 0; c < coordCount; ++c) values[c] = (k + 1) * 10 + c;
    // Every knot solves a rotating subset; the last 30 knots cover all 30 coordinates.
    const solvedCoord: number = k % coordCount;
    const asked: readonly IAutoMovieResolvedPart[] = [{
      statements: Int32Array.of(0),
      unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(solvedCoord) }],
      after: new Int32Array(0),
    }];
    const knot: ISolvedKnot = {
      second,
      get asked(): readonly IAutoMovieResolvedPart[] {
        ++askedReads;
        return asked;
      },
      parts: [],
      pose: {
        bodies: [{
          body: 0,
          root: TRIAL_ORIGIN,
          velocity: null,
          values,
          rates: null,
        }],
      },
    };
    known.push(knot);
  }

  // Coordinate 0 starts from a base (begins === true) and must be excluded; all others read their latest knot < 5.0 s.
  const cutoff: number = 5.0; // k = 0..99 have second < 5.0 (last knot is k = 99, second = 4.95).
  const result = lastPosture(
    cutoff,
    open,
    (_body, coord) => coord === 0,
    known,
    (_body, coord, at) => coord * 0.1 + at,
  );

  const own = result.get(0);
  assert.ok(own);
  assert.equal(own.has(0), false);
  assert.equal(own.size, coordCount - 1);
  for (let c: number = 1; c < coordCount; ++c) {
    // Latest k < 100 with k % 30 === c is k = 90 + c if c < 10 else 60 + c.
    const latestK: number = c < 10 ? 90 + c : 60 + c;
    const expected: number = (latestK + 1) * 10 + c - (c * 0.1 + latestK * 0.05);
    assert.ok(Math.abs(own.get(c)! - expected) < 1e-12, `coord ${c}: ${own.get(c)} vs ${expected}`);
  }
  // Positive control: nested per-coordinate scan reads `asked` ~ (coordCount - 1) * 15 > 400 times.
  // Single reverse pass visits only the latest 30 knots before stopping early (<= 30 reads).
  assert.ok(askedReads <= coordCount, `expected <= ${coordCount} knot scans with early exit, got ${askedReads}`);
});
