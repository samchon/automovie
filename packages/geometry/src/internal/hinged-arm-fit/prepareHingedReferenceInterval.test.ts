import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryRomTolerance } from "../../rom/AutoMovieGeometryRomTolerance";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareHingedReferenceInterval } from "./prepareHingedReferenceInterval";

const prepareAxisAngle = AutoMovieGeometryQuaternion.prepareAxisAngle;

const ABOUT_Z = prepareAxisAngle({ x: 0, y: 0, z: 1 });

describe("prepareHingedReferenceInterval", (): void => {
  test("adds constant lower distance when upper reference is null and geodesic lower bound when present", (): void => {
    const lowerOnly = prepareHingedReferenceInterval(null, 2)(
      (low, high) => low + high,
      ABOUT_Z,
      15,
    );
    assert.equal(lowerOnly(10, 20), 30 + 2 * 15);

    // Reference at 0° about +Z; on bracket [80°, 100°], midpoint 90° is 90° away from reference,
    // half-width is 10°, so minimum = 90 - 10 - RomTolerance = 80 - RomTolerance!
    const withUpper = prepareHingedReferenceInterval(ABOUT_Z(0), 0.5)(
      () => 3,
      ABOUT_Z,
      10,
    );
    const expected: number = 3 + 0.5 * (80 - AutoMovieGeometryRomTolerance + 10);
    assert.ok(Math.abs(withUpper(80, 100) - expected) <= 1e-12);

    // Bracket [-5°, 5°] contains the 0° reference -> minimum clamps to 0.
    assert.ok(Math.abs(withUpper(-5, 5) - (3 + 0.5 * 10)) <= 1e-12);
  });
});
