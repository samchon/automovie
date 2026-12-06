import type { IAutoMovieQuaternion } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { humanTravelLeafWalkPlanTwist } from "./humanTravelLeafWalkPlanTwist";

function aboutY(degrees: number): IAutoMovieQuaternion {
  const half: number = (degrees * Math.PI) / 360;
  return { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) };
}

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= 1e-9, `${actual} against ${expected}`);
}

test("reads a yaw about the vertical in degrees", () => {
  near(humanTravelLeafWalkPlanTwist(aboutY(30)), 30);
  near(humanTravelLeafWalkPlanTwist(aboutY(-75)), -75);
  assert.equal(humanTravelLeafWalkPlanTwist(aboutY(0)), 0);
});

test("wraps the yaw into a half-open turn about zero", () => {
  near(humanTravelLeafWalkPlanTwist(aboutY(200)), -160);
  near(humanTravelLeafWalkPlanTwist(aboutY(-200)), 160);
});

test("reads a quaternion and its negation as one yaw", () => {
  const q: IAutoMovieQuaternion = aboutY(40);
  near(humanTravelLeafWalkPlanTwist({ x: -q.x, y: -q.y, z: -q.z, w: -q.w }), 40);
});
