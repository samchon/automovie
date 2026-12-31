import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { evaluateBernsteinVector } from "./evaluateBernsteinVector";
import { interpolateBernsteinRow } from "./interpolateBernsteinRow";

describe("evaluateBernsteinVector", () => {
  test("evaluates each coordinate of a quadratic", () => {
    // x = 2t, y = 4t(1 - t): at t = 1/2, (1, 1, 0).
    assert.deepEqual(
      evaluateBernsteinVector([[0, 0, 0], [1, 2, 0], [2, 0, 0]], 0.5),
      [1, 1, 0],
    );
  });

  test("copies an end coefficient instead of aliasing it", () => {
    const c: AutoMovieVector3Tuple[] = [[1, 2, 3], [4, 5, 6]];
    const start: AutoMovieVector3Tuple = evaluateBernsteinVector(c, 0);
    assert.deepEqual(start, [1, 2, 3]);
    assert.notEqual(start, c[0]);
    assert.deepEqual(evaluateBernsteinVector(c, 1), [4, 5, 6]);
  });

  test("reads a cubic with the bits of the general reduction and leaves its controls alone", () => {
    const c: AutoMovieVector3Tuple[] = [[0.1, -7, 1e8], [0.7, 1 / 3, 0.3], [-1.9, 2e-9, 5], [4.3, 11, -1e8]];
    const before: AutoMovieVector3Tuple[] = structuredClone(c);
    for (const t of [0.1, 1 / 3, 0.77]) {
      const row: AutoMovieVector3Tuple[] = structuredClone(c);
      for (let length: number = 4; length > 1; --length) interpolateBernsteinRow(row, length, t);
      evaluateBernsteinVector(c, t).forEach((value: number, axis: number): void =>
        assert.ok(Object.is(value, row[0]![axis]), `${t}, ${axis}`),
      );
    }
    assert.deepEqual(c, before);
  });
});
