import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieAngleRange, IAutoMovieVector3 } from "@automovie/interface";

import { rangeFromRest } from "./rangeFromRest";

const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
const DOWN: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };

/** A bone that points `ahead` degrees from straight down toward +Z. */
function bone(ahead: number): IAutoMovieVector3 {
  const angle: number = (ahead * Math.PI) / 180;
  return { x: 0, y: -Math.cos(angle), z: Math.sin(angle) };
}

function near(actual: IAutoMovieAngleRange, min: number, max: number): void {
  assert.ok(Math.abs(actual.min - min) < 1e-9 && Math.abs(actual.max - max) < 1e-9,
    `${actual.min} to ${actual.max} is not ${min} to ${max}`);
}

describe("rangeFromRest", (): void => {
  test("counts from the stated direction about any axis", (): void => {
    const limit: IAutoMovieAngleRange = { min: -20, max: 45 };
    near(rangeFromRest(limit, Z, DOWN, DOWN), -20, 45);
    // From +x the rest stands at -90 degrees, so the same measure lies past it.
    near(rangeFromRest({ min: -110, max: -45 }, Z, DOWN, X), -20, 45);
    // A level axis is no condition, and neither is a length of one.
    near(rangeFromRest(limit, { x: 0, y: 5, z: 0 }, X, { x: 3, y: 1, z: 0 }), -20, 45);
  });

  test("moves the range by the bend of the rest", (): void => {
    // A pastern 32.6 degrees ahead of its cannon.
    near(rangeFromRest({ min: -71.8, max: 75 }, X, bone(32.6), DOWN), -39.2, 107.6);
    near(rangeFromRest({ min: -10, max: 20 }, X, bone(5), DOWN), -5, 25);
  });

  test("reads the rest in the turn of its range", (): void => {
    // Straight up from straight down, by a range that ends past the half turn.
    near(rangeFromRest({ min: -275, max: -85 }, X, bone(180), DOWN), -95, 95);
    near(rangeFromRest({ min: 85, max: 275 }, X, bone(180), DOWN), -95, 95);
  });

  test("keeps a rest that stands on the end of its range", (): void => {
    near(rangeFromRest({ min: -140, max: 0 }, X, DOWN, DOWN), -140, 0);
    near(rangeFromRest({ min: 32.6, max: 140 }, X, bone(-32.6), DOWN), 0, 107.4);
  });

  test("refuses a rest outside its range, and an angle that is none", (): void => {
    assert.throws(() => rangeFromRest({ min: 10, max: 20 }, X, DOWN, DOWN), /Rests at 0 degrees, outside its 10 to 20/u);
    assert.throws(() => rangeFromRest({ min: 20, max: 10 }, X, DOWN, DOWN), /is none/u);
    assert.throws(() => rangeFromRest({ min: -10, max: 20 }, X, DOWN, X), /directions beside it/u);
  });
});
