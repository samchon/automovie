import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { prepareShortestArcFrom } from "./prepareShortestArcFrom";
import { shortestArcBetween } from "./shortestArcBetween";

const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const QUARTER_Z: IAutoMovieQuaternion = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };

/* q and -q are one rotation. */
function near(actual: IAutoMovieQuaternion, expected: IAutoMovieQuaternion): void {
  const sign: number = Math.sign(actual.x * expected.x + actual.y * expected.y + actual.z * expected.z + actual.w * expected.w);
  for (const key of ["x", "y", "z", "w"] as const)
    assert.ok(Math.abs(sign * actual[key] - expected[key]) <= 16 * Number.EPSILON, `${key}: ${actual[key]}`);
}

describe("shortestArcBetween", (): void => {
  test("turns directions independently of their lengths", (): void => {
    near(shortestArcBetween({ x: 2, y: 0, z: 0 }, { x: 0, y: 5, z: 0 }), QUARTER_Z);
  });

  test("degrades a zero vector on either side, or the same direction, to the identity", (): void => {
    for (const [from, to] of [[X, X], [ZERO, X], [X, ZERO]] as const) near(shortestArcBetween(from, to), IDENTITY);
  });
});

describe("prepareShortestArcFrom", (): void => {
  test("snapshots a scaled source and turns scaled and opposite targets like the direct entry", (): void => {
    const source: IAutoMovieVector3 = { x: 2, y: 0, z: 0 };
    const read = prepareShortestArcFrom(source);
    source.x = 0;
    source.y = 3;
    near(read({ x: 0, y: 5, z: 0 }), QUARTER_Z);
    near(read({ x: -1, y: 0, z: 0 }), { x: 0, y: 0, z: 1, w: 0 });
  });
});
