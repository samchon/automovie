import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieRigRange, IAutoMovieVector3 } from "@automovie/interface";

import { rangeFromRest } from "./rangeFromRest";

const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
const DOWN: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };

/** A bone that points `ahead` degrees from straight down toward +Z. */
function bone(ahead: number): IAutoMovieVector3 {
  const angle: number = (ahead * Math.PI) / 180;
  return { x: 0, y: -Math.cos(angle), z: Math.sin(angle) };
}

function near(actual: IAutoMovieRigRange, least: number, most: number): void {
  assert.ok(Math.abs(actual.least - least) < 1e-9 && Math.abs(actual.most - most) < 1e-9,
    `${actual.least} to ${actual.most} is not ${least} to ${most}`);
}

describe("rangeFromRest", (): void => {
  test("counts from the stated direction about any axis", (): void => {
    const limit: IAutoMovieRigRange = { least: -20, most: 45 };
    near(rangeFromRest(limit, Z, DOWN, DOWN), -20, 45);
    // From +x the rest stands at -90 degrees, so the same measure lies past it.
    near(rangeFromRest({ least: -110, most: -45 }, Z, DOWN, X), -20, 45);
    // A level axis is no condition, and neither is a length of one.
    near(rangeFromRest(limit, { x: 0, y: 5, z: 0 }, X, { x: 3, y: 1, z: 0 }), -20, 45);
  });

  test("moves the range by the bend of the rest", (): void => {
    // A pastern 32.6 degrees ahead of its cannon.
    near(rangeFromRest({ least: -71.8, most: 75 }, X, bone(32.6), DOWN), -39.2, 107.6);
    near(rangeFromRest({ least: -10, most: 20 }, X, bone(5), DOWN), -5, 25);
  });

  test("reads the rest in the turn of its range", (): void => {
    // Straight up from straight down, by a range that ends past the half turn.
    near(rangeFromRest({ least: -275, most: -85 }, X, bone(180), DOWN), -95, 95);
    near(rangeFromRest({ least: 85, most: 275 }, X, bone(180), DOWN), -95, 95);
  });

  test("keeps a rest that stands on the end of its range", (): void => {
    near(rangeFromRest({ least: -140, most: 0 }, X, DOWN, DOWN), -140, 0);
    near(rangeFromRest({ least: 32.6, most: 140 }, X, bone(-32.6), DOWN), 0, 107.4);
  });

  test("refuses a rest outside its range, and an angle that is none", (): void => {
    assert.throws(() => rangeFromRest({ least: 10, most: 20 }, X, DOWN, DOWN), /Rests at 0 degrees, outside its 10 to 20/u);
    assert.throws(() => rangeFromRest({ least: 20, most: 10 }, X, DOWN, DOWN), /is none/u);
    assert.throws(() => rangeFromRest({ least: -10, most: 20 }, X, DOWN, X), /directions beside it/u);
  });
});
