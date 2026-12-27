import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { DEFAULT_JOINT_AXES } from "./DEFAULT_JOINT_AXES";
import { prepareLimbReach } from "./prepareLimbReach";

/** The direction at an angle from +Y, at an azimuth that counts from +X towards -Z. */
function toward(angle: number, azimuth: number): IAutoMovieVector3 {
  const [a, b] = [(angle * Math.PI) / 180, (azimuth * Math.PI) / 180];
  return { x: AutoMovieGeometryMath.sin(a) * AutoMovieGeometryMath.cos(b), y: AutoMovieGeometryMath.cos(a), z: -AutoMovieGeometryMath.sin(a) * AutoMovieGeometryMath.sin(b) };
}

test("a border runs straight between its values, all around, and no farther than the reach", (): void => {
  const { most, past } = prepareLimbReach({ axes: DEFAULT_JOINT_AXES, border: [40, 80, 120, 60], reach: 100 });
  for (const [azimuth, end] of [[0, 40], [45, 60], [90, 80], [135, 90], [180, 100], [270, 60], [315, 50], [-45, 50], [405, 60]] as const) {
    assert.ok(Math.abs(most(azimuth) - end) < 1e-9, `${azimuth}`);
    for (const beyond of [-10, 0, 10])
      assert.ok(Math.abs(past(toward(end + beyond, azimuth)) - beyond) < 1e-9, `${azimuth} ${beyond}`);
  }
  assert.ok(past({ x: 0, y: 1, z: 0 }) < 0);
});
