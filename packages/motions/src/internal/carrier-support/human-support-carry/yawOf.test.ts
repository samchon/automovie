import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreQuaternion } from "@automovie/core";


import { yawOf } from "./yawOf";

/** Rounding of a few rotations, degrees. */
const ROUNDING: number = 1e-9;

describe("yawOf", () => {
  test("reads the turn about world up in degrees", () => {
    const about = AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
    for (const degrees of [0, 90, -135, 179])
      assert.ok(Math.abs(yawOf(about(degrees)) - degrees) <= ROUNDING);
  });

  test("ignores a pitch that keeps the heading", () => {
    // Pitching about +x tilts +z within the y-z plane, so its heading stays 0.
    const pitched = AutoMovieCoreQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(30);
    assert.ok(Math.abs(yawOf(pitched)) <= ROUNDING);
  });
});
