import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { bearing } from "./bearing";

const FROM: IAutoMovieVector3 = { x: 1, y: 0.5, z: -2 };

/** The floor point at a distance along a heading from {@link FROM}. */
function along(heading: number, distance: number): IAutoMovieVector3 {
  const h: number = (heading * Math.PI) / 180;
  return {
    x: FROM.x + distance * Math.sin(h),
    y: 3,
    z: FROM.z + distance * Math.cos(h),
  };
}

describe("bearing", () => {
  test("reads a target's heading relative to the performer's", () => {
    for (const heading of [0, 30, -90, 170])
      for (const off of [0, 25, -60, 120])
        assert.ok(
          Math.abs(bearing(heading, FROM, along(heading + off, 2)) - off) < 1e-9,
          `${heading} ${off}`,
        );
  });

  test("ignores height and distance", () => {
    const near: number = bearing(40, FROM, along(75, 0.5));
    const far: number = bearing(40, { ...FROM, y: -4 }, along(75, 9));
    assert.ok(Math.abs(near - far) < 1e-9);
  });

  test("is positive toward the performer's left, world +X when facing +Z", () => {
    assert.ok(bearing(0, FROM, { x: FROM.x + 1, y: 0, z: FROM.z + 1 }) > 0);
    assert.ok(bearing(0, FROM, { x: FROM.x - 1, y: 0, z: FROM.z + 1 }) < 0);
  });

  test("measures a target's bearing off a floor heading, positive to the left", () => {
    const from: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    assert.equal(bearing(0, from, { x: 0, y: 5, z: 2 }), 0);
    // Facing +z, +x is to the performer's left.
    assert.equal(bearing(0, from, { x: 2, y: 0, z: 0 }), 90);
    // Facing +x after a quarter turn, +z is to the right.
    assert.ok(Math.abs(bearing(90, from, { x: 0, y: 0, z: 2 }) + 90) <= 1e-9);
  });
});
