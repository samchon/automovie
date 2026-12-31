import assert from "node:assert/strict";
import { test } from "vitest";

import { cosBinary64, sinBinary64 } from "../binary64/binary64Operations";
import { of } from "../rigid-transforms/transform";
import { turnToPlane } from "./turnToPlane";

test("accepts rest plane coincidence within metre rounding across phases 0, 30 and 90 while rejecting real misses and excluded zero (#8242)", (): void => {
  const origin = { x: 0.2, y: 0.3, z: -0.1 };
  const about = { x: 0, y: 0, z: 1 };
  const radius: number = 1.5;
  const planeRot = { x: 0, y: 0, z: 0, w: 1 }; // normal = +Y

  for (const phaseDeg of [0, 30, 90] as const) {
    const rad: number = phaseDeg * (Math.PI / 180);
    // For normal = +Y and axis = +Z, Rodrigues: y(theta) = arm.y * cos(theta) + arm.x * sin(theta).
    // Phase 0 -> arm along +Y; Phase 30 -> arm 30 deg off +Y; Phase 90 -> arm along +X.
    const arm = {
      x: radius * sinBinary64(rad),
      y: radius * cosBinary64(rad),
      z: 0.4,
    };
    const exactY: number = origin.y + arm.y;
    const ulp: number = Number.EPSILON * Math.max(1, Math.abs(exactY));

    // Both +1 ULP and -1 ULP plane shifts at rest must return 0 when 0 is inside [0, 360].
    for (const delta of [-ulp, 0, ulp]) {
      const plane = of({ x: 0, y: exactY + delta, z: 0 }, planeRot);
      assert.equal(
        turnToPlane(origin, about, arm, plane, false),
        0,
        `phase=${phaseDeg} delta=${delta}`,
      );
    }
  }

  // Negative control at phase 0: genuine miss beyond radius must still throw when no `within` clamp is given.
  const arm0 = { x: 0, y: radius, z: 0 };
  const missedPlane = of({ x: 0, y: origin.y + radius + 1e-9, z: 0 }, planeRot);
  assert.throws(
    () => turnToPlane(origin, about, arm0, missedPlane, false),
    /misses the plane/,
  );

  // Range excluding zero: rest coincidence must NOT return 0 when min > 0; must solve inside [min, max].
  const arm30 = {
    x: radius * sinBinary64(30 * (Math.PI / 180)),
    y: radius * cosBinary64(30 * (Math.PI / 180)),
    z: 0,
  };
  const exactPlane30 = of({ x: 0, y: origin.y + arm30.y, z: 0 }, planeRot);
  const nonzeroAngle: number = turnToPlane(
    origin,
    about,
    arm30,
    exactPlane30,
    false,
    { min: 10, max: 180 },
  );
  assert.ok(
    nonzeroAngle >= 10 && Math.abs(nonzeroAngle - 60) <= 1e-9,
    `expected ~60 deg inside [10, 180], got ${nonzeroAngle}`,
  );
});
