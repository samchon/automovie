import type { IAutoMovieQuaternion } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { humanTravelLeafHoldsLostAngle } from "./humanTravelLeafHoldsLostAngle";

function aboutY(degrees: number): IAutoMovieQuaternion {
  const half: number = (degrees * Math.PI) / 360;
  return { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) };
}

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= 1e-9, `${actual} against ${expected}`);
}

test("measures the turn between two orientations in degrees", () => {
  near(humanTravelLeafHoldsLostAngle(aboutY(0), aboutY(90)), 90);
  near(humanTravelLeafHoldsLostAngle(aboutY(30), aboutY(-15)), 45);
  assert.equal(humanTravelLeafHoldsLostAngle(aboutY(20), aboutY(20)), 0);
});

test("reads a quaternion and its negation as one orientation", () => {
  const q: IAutoMovieQuaternion = aboutY(70);
  const negated: IAutoMovieQuaternion = { x: -q.x, y: -q.y, z: -q.z, w: -q.w };
  assert.equal(humanTravelLeafHoldsLostAngle(q, negated), 0);
  near(humanTravelLeafHoldsLostAngle(aboutY(0), { ...aboutY(250) }), 110);
});

test("holds a rounded dot product above one to no turn", () => {
  // A unit quaternion's rounded self dot product may exceed one.
  const q: IAutoMovieQuaternion = { x: 0.6, y: 0.48, z: 0.36, w: 0.528 };
  const angle: number = humanTravelLeafHoldsLostAngle(q, q);
  assert.ok(Number.isFinite(angle) && angle >= 0 && angle < 1e-5, `${angle}`);
});
