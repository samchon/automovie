import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMANOID_JOINT_AXES } from "./HUMANOID_JOINT_AXES";
import { HUMAN_JOINT_LIMITS } from "./HUMAN_JOINT_LIMITS";
import type { ILimbReach } from "./ILimbReach";
import { prepareLimbClearance } from "./prepareLimbClearance";
import { prepareLimbReach } from "./prepareLimbReach";

const axes = HUMANOID_JOINT_AXES.leftUpperArm!;

/** The direction at an angle from the twist axis, at an azimuth from the flexion axis, both in degrees. */
function toward({ along, from, across }: ILimbReach, azimuth: number, swing: number): IAutoMovieVector3 {
  const [turn, tilt]: [number, number] = [AutoMovieGeometryMath.radians(azimuth), AutoMovieGeometryMath.radians(swing)];
  const part = (axis: "x" | "y" | "z"): number =>
    along[axis] * AutoMovieGeometryMath.cos(tilt) + (from[axis] * AutoMovieGeometryMath.cos(turn) + across[axis] * AutoMovieGeometryMath.sin(turn)) * AutoMovieGeometryMath.sin(tilt);
  return { x: part("x"), y: part("y"), z: part("z") };
}

test("a cone of 40 degrees leaves a direction the rest of its angle, less the half degree of a piece", (): void => {
  const reach: ILimbReach = prepareLimbReach({ axes, border: [40, 40, 40, 40] });
  const clearance = prepareLimbClearance(reach);
  for (const swing of [0, 10, 25, 39, 60]) {
    const left: number = Math.abs(40 - swing);
    const told: number = clearance(toward(reach, 77.3, swing));
    assert.ok(told <= left && told >= left - 0.6, `${swing}: ${told}`);
  }
});

test("no direction meets the border of the shoulder nearer than it is told", (): void => {
  const { border, reach: farthest } = HUMAN_JOINT_LIMITS.leftUpperArm!.swingTwist!;
  const reach: ILimbReach = prepareLimbReach({ axes, border: border!, reach: farthest });
  const clearance = prepareLimbClearance(reach);
  for (let azimuth: number = 0.5; azimuth < 360; azimuth += 15) {
    const end: number = reach.most(azimuth);
    for (const share of [0.25, 0.5, 0.9]) {
      const told: number = clearance(toward(reach, azimuth, share * end));
      assert.ok(told <= (1 - share) * end, `${azimuth}, ${share}: ${told}`);
    }
  }
});
