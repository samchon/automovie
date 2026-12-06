import type { IAutoMovieJointAxes, IAutoMovieQuaternion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareAdmitArticulatedRotation } from "./prepareAdmitArticulatedRotation";

// The twist axis is +z.
const AXES: IAutoMovieJointAxes = { flexion: { x: 1, y: 0, z: 0 }, abduction: { x: 0, y: 1, z: 0 }, twist: { x: 0, y: 0, z: 1 } };
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const REST = { flexion: null, abduction: null, twist: null };

function turn(axis: "x" | "z", degrees: number): IAutoMovieQuaternion {
  const half: number = (degrees * Math.PI) / 360;
  return axis === "x" ? { x: Math.sin(half), y: 0, z: 0, w: Math.cos(half) } : { x: 0, y: 0, z: Math.sin(half), w: Math.cos(half) };
}

describe("prepareAdmitArticulatedRotation", () => {
  test("admits anything under a free limit", () => {
    prepareAdmitArticulatedRotation("ball", { type: "free" }, AXES)({ flexion: 400, abduction: null, twist: null }, turn("x", 170));
  });

  test("checks each clinical angle against its range and a null range as locked at zero", () => {
    const admit = prepareAdmitArticulatedRotation(
      "ball",
      { type: "clinical", constraint: { flexion: { min: 0, max: 90 }, abduction: null, twist: { min: -20, max: 20 } } },
      AXES,
    );
    admit({ flexion: 45, abduction: 0, twist: -20 }, IDENTITY);
    admit(REST, IDENTITY);
    assert.throws(() => admit({ flexion: 91, abduction: null, twist: null }, IDENTITY), /Articulated ball\.flexion violates its declared range/);
    assert.throws(() => admit({ flexion: 0, abduction: 1, twist: null }, IDENTITY), /ball\.abduction/);
    assert.throws(() => admit({ flexion: 0, abduction: null, twist: 21 }, IDENTITY), /ball\.twist/);
  });

  test("caps the clinical swing of flexion and abduction together", () => {
    const admit = prepareAdmitArticulatedRotation(
      "ball",
      { type: "clinical", constraint: { flexion: { min: -90, max: 90 }, abduction: { min: -90, max: 90 }, twist: null, swingDeg: 60 } },
      AXES,
    );
    // (40, 40) swings 2 acos(cos^2 20) = 55.9 degrees; (50, 50) swings 2 acos(cos^2 25) = 69.5.
    admit({ flexion: 40, abduction: 40, twist: null }, IDENTITY);
    assert.throws(() => admit({ flexion: 50, abduction: 50, twist: null }, IDENTITY), /Articulated ball swings past its cap/);
  });

  test("reads a cone limit from the turn's swing and twist", () => {
    const admit = prepareAdmitArticulatedRotation("ball", { type: "cone", swing: 30, twist: { min: -10, max: 10 } }, AXES);
    admit(REST, turn("x", 29));
    admit(REST, turn("z", 9));
    assert.throws(() => admit(REST, turn("x", 31)), /Articulated ball swings past its limit/);
    assert.throws(() => admit(REST, turn("z", -11)), /Articulated ball twists past its limit/);
  });

  test("reads a swing-twist limit's reach, a half turn when absent", () => {
    const reached = prepareAdmitArticulatedRotation("ball", { type: "swing-twist", limit: { twist: { min: -10, max: 10 }, reach: 30 } }, AXES);
    assert.throws(() => reached(REST, turn("x", 31)), /swings past its limit/);
    prepareAdmitArticulatedRotation("ball", { type: "swing-twist", limit: { twist: { min: -10, max: 10 } } }, AXES)(REST, turn("x", 170));
  });
});
