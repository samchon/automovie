import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { powerOfTwo } from "../../binary64/binary64Operations/powerOfTwo";
import { angleBetween } from "./angleBetween";
import { dot } from "./dot";

function vector(x: number, y: number, z: number): IAutoMovieVector3 {
  return { x, y, z };
}

describe("angleBetween", () => {
  test("reads 0 for parallel, π for opposite and π/2 for perpendicular directions", () => {
    assert.equal(angleBetween(vector(2, 0, 0), vector(5, 0, 0)), 0);
    assert.equal(angleBetween(vector(1, 0, 0), vector(-3, 0, 0)), Math.PI);
    assert.equal(angleBetween(vector(1, 0, 0), vector(0, 0, 4)), Math.PI / 2);
    assert.equal(angleBetween(vector(0, 1, 0), vector(0, 1, 0)), 0);
  });

  test("ignores the operands' lengths and order", () => {
    const a: IAutoMovieVector3 = vector(0.3, -1.2, 0.7);
    const b: IAutoMovieVector3 = vector(-2, 0.5, 1.5);
    assert.equal(angleBetween(a, b), angleBetween(b, a));
    assert.ok(Math.abs(angleBetween(vector(3, -12, 7), vector(-8, 2, 6)) - angleBetween(a, b)) < 1e-15);
  });

  test("resolves a nearly parallel angle that the arc cosine of the dot rounds to zero", () => {
    const tilt: number = 1e-9;
    const a: IAutoMovieVector3 = vector(1, 0, 0);
    const b: IAutoMovieVector3 = vector(Math.cos(tilt), Math.sin(tilt), 0);
    assert.equal(Math.acos(Math.min(1, dot(a, b))), 0);
    assert.ok(Math.abs(angleBetween(a, b) - tilt) <= 1e-24);
    const opposite: IAutoMovieVector3 = vector(-Math.cos(tilt), Math.sin(tilt), 0);
    assert.ok(Math.abs(Math.PI - angleBetween(a, opposite) - tilt) <= 1e-15);
  });

  test("reads 0 when either operand is the zero vector", () => {
    const zero: IAutoMovieVector3 = vector(0, 0, 0);
    assert.equal(angleBetween(zero, vector(1, 2, 3)), 0);
    assert.equal(angleBetween(vector(1, 2, 3), zero), 0);
    assert.equal(angleBetween(zero, vector(-1, -1, -1)), 0);
    assert.equal(angleBetween(vector(-1, -1, -1), zero), 0);
    assert.equal(angleBetween(zero, zero), 0);
  });

  test("preserves right angle across extreme binary64 scales", () => {
    const tiny: number = powerOfTwo(-600);
    const huge: number = powerOfTwo(600);
    assert.equal(angleBetween(vector(tiny, 0, 0), vector(0, tiny, 0)), Math.PI / 2);
    assert.equal(angleBetween(vector(huge, 0, 0), vector(0, huge, 0)), Math.PI / 2);
    assert.equal(angleBetween(vector(tiny, 0, 0), vector(-tiny, 0, 0)), Math.PI);
  });
});
