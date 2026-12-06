import type { IAutoMovieJointAxes, IAutoMovieJointConstraint, IAutoMovieQuaternion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareSwingTwistChartPlacement } from "./prepareSwingTwistChartPlacement";
import { prepareSwingTwistRange } from "./prepareSwingTwistRange";

// Twist about +z; the disc's x axis swings toward +x and its y axis toward +y.
const AXES: IAutoMovieJointAxes = {
  flexion: { x: 1, y: 0, z: 0 },
  abduction: { x: 0, y: 1, z: 0 },
  twist: { x: 0, y: 0, z: 1 },
};
const RANGE: IAutoMovieJointConstraint = {
  flexion: { min: -90, max: 90 },
  abduction: { min: -90, max: 90 },
  twist: { min: -180, max: 180 },
  swingTwist: { twist: { min: -15, max: 15 }, reach: 45 },
};
const JOINT = prepareSwingTwistRange("leftUpperArm", { axes: AXES }, RANGE);

function same(actual: IAutoMovieQuaternion, expected: IAutoMovieQuaternion): void {
  for (const key of ["x", "y", "z", "w"] as const)
    assert.ok(Math.abs(actual[key] - expected[key]) <= 1e-12, `${key}: ${actual[key]} vs ${expected[key]}`);
}

function half(degrees: number): [number, number] {
  return [Math.sin((degrees * Math.PI) / 360), Math.cos((degrees * Math.PI) / 360)];
}

describe("prepareSwingTwistChartPlacement", () => {
  test("turns the disc centre by the twist alone", () => {
    const [s, c] = half(30);
    same(prepareSwingTwistChartPlacement(JOINT, () => 45)({ x: 0, y: 0, twist: 30 }), { x: 0, y: 0, z: s, w: c });
  });

  test("swings the rim by the radius along the shortest arc from the twist axis", () => {
    // +z toward +x by 45 degrees: a turn about +y.
    const [s, c] = half(45);
    same(prepareSwingTwistChartPlacement(JOINT, () => 45)({ x: 1, y: 0, twist: 0 }), { x: 0, y: s, z: 0, w: c });
  });

  test("reads the radius at the place's azimuth and scales it by the distance from the centre", () => {
    const asked: number[] = [];
    const placement = prepareSwingTwistChartPlacement(JOINT, (azimuth: number): number => {
      asked.push(azimuth);
      return 60;
    });
    // Half of 60 degrees toward +y: a 30 degree turn about -x.
    const [s, c] = half(30);
    same(placement({ x: 0, y: 0.5, twist: 0 }), { x: -s, y: 0, z: 0, w: c });
    assert.equal(asked.length, 1);
    assert.ok(Math.abs(asked[0]! - 90) <= 1e-12);
  });

  test("lifts the clinical twist into the rig by the joint's frame", () => {
    const framed = prepareSwingTwistRange("leftUpperArm", { axes: AXES, frame: { twist: { sign: -1, neutral: 10 } } }, RANGE);
    // rig = (clinical - neutral) / sign = (30 - 10) / -1 = -20.
    const [s, c] = half(-20);
    same(prepareSwingTwistChartPlacement(framed, () => 45)({ x: 0, y: 0, twist: 30 }), { x: 0, y: 0, z: s, w: c });
  });
});
