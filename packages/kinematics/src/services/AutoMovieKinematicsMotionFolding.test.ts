import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
  IAutoMovieTolerance,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../internal/test/acceptStaged";
import { evaluateStagedCurve } from "../internal/test/evaluateStagedCurve";
import { raiseBoom } from "../internal/test/raiseBoom";
import { AutoMovieKinematicsMotionFolding } from "./AutoMovieKinematicsMotionFolding";

describe("A movement with the fewest numbers", (): void => {
  const tolerance: IAutoMovieTolerance = { distance: 1e-6, angle: 1e-6, time: 1e-6 };
  const curve = (times: readonly number[], rows: readonly (readonly number[])[]): IAutoMovieStagedCurve =>
    ({ kind: "scalar", width: 1, times: Float64Array.from(times), coefficients: Float64Array.from(rows.flat()) });

  test("a correction is added and every value is the sum", (): void => {
    const { pieces } = raiseBoom(60);
    const body = pieces[1];
    assert.ok(body);
    const bump = curve([2, 3, 4], [[0, 0, -30, 20], [-10, 0, 30, -20]]);
    const correction: IAutoMovieResolvedPieces = {
      ...body, interval: { start: 2, end: 4 }, place: null, attitude: null, still: new Float64Array(body.still.length),
      coordinates: body.coordinates.map((_, number) => (number === 1 ? bump : null)),
    };
    const folded = acceptStaged(AutoMovieKinematicsMotionFolding.fold({ pieces, corrections: [correction], demand: null, tolerance }));
    const after = folded.find((one) => one.body === 1)?.coordinates[1];
    for (const second of [0.5, 2, 2.3, 3, 3.9, 5]) {
      const added: number = second < 2 || second > 4 ? 0 : (evaluateStagedCurve(bump, second)[0] ?? 0);
      const expected: number = (evaluateStagedCurve(body.coordinates[1], second)[0] ?? 0) + added;
      assert.ok(Math.abs((evaluateStagedCurve(after, second)[0] ?? 0) - expected) < 1e-9);
    }
  });

  test("a curve that does not move becomes a value, and a needless knot goes", (): void => {
    const { pieces } = raiseBoom(60);
    const coordinates = pieces[1]?.coordinates.map((one, number) =>
      (number === 2 ? curve([0, 6], [[33, 0, 0, 0]]) : number === 3 ? curve([0, 2, 6], [[1, 2, 0, 0], [5, 2, 0, 0]]) : one)) ?? [];
    const folded = acceptStaged(AutoMovieKinematicsMotionFolding.fold({
      pieces: pieces.map((one) => (one.body === 1 ? { ...one, coordinates } : one)), corrections: [], demand: null, tolerance,
    })).find((one) => one.body === 1);
    assert.equal(folded?.coordinates[2], null);
    assert.equal(folded?.still[2], 33);
    assert.equal(folded?.coordinates[3]?.times.length, 2);
  });
});
