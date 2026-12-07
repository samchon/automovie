import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanFootGeometrySided } from "./humanFootGeometrySided";

describe("humanFootGeometrySided", () => {
  test("turns z over on the right and keeps the left as a copy", () => {
    const p: AutoMovieVector3Tuple = [12, 34, 56];
    assert.deepEqual(humanFootGeometrySided(p, -1), [12, 34, -56]);
    const left: AutoMovieVector3Tuple = humanFootGeometrySided(p, 1);
    assert.deepEqual(left, [12, 34, 56]);
    assert.notEqual(left, p);
  });

  test("is its own inverse on the right", () => {
    const p: AutoMovieVector3Tuple = [-3.5, 0.25, 7.125];
    assert.deepEqual(humanFootGeometrySided(humanFootGeometrySided(p, -1), -1), p);
  });
});
