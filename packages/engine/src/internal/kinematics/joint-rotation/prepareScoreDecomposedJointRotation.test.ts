import type { IAutoMovieJointAxes, IAutoMovieResolvedJointAngles } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareJointToQuaternionOnBasis } from "./prepareJointToQuaternionOnBasis";
import { prepareScoreDecomposedJointRotation } from "./prepareScoreDecomposedJointRotation";

const X = { x: 1, y: 0, z: 0 };
const Y = { x: 0, y: 1, z: 0 };
const Z = { x: 0, y: 0, z: 1 };

function near(actual: IAutoMovieResolvedJointAngles, expected: IAutoMovieResolvedJointAngles): void {
  for (const key of ["flexion", "abduction", "twist"] as const)
    assert.ok(Math.abs(actual[key] - expected[key]) <= 1e-9, `${key}: ${actual[key]} vs ${expected[key]}`);
}

describe("prepareScoreDecomposedJointRotation", () => {
  test("reads back the angles it composed in each rotation order and handedness", () => {
    const bases: Record<string, IAutoMovieJointAxes> = {
      "flexion-abduction-twist": { flexion: X, abduction: Y, twist: Z, rotationOrder: "flexion-abduction-twist" },
      distal: { flexion: X, abduction: Y, twist: Z, twistPlacement: "distal" },
      proximal: { flexion: X, abduction: Y, twist: Z },
      // x * z = -y: a left-handed triple.
      "left-handed": { flexion: X, abduction: Z, twist: Y },
    };
    const angles = { flexion: 30, abduction: 20, twist: 40 };
    for (const [name, basis] of Object.entries(bases)) {
      const read = prepareScoreDecomposedJointRotation(basis, undefined, undefined);
      const score = read(prepareJointToQuaternionOnBasis(basis)(angles));
      assert.equal(score.overshoot, undefined, name);
      near(score.angles, angles);
    }
  });

  test("reads through the clinical frame it composed with", () => {
    const basis: IAutoMovieJointAxes = { flexion: X, abduction: Y, twist: Z };
    const frame = { flexion: { sign: -1 as const, neutral: 10 }, twist: { sign: -1 as const, neutral: 0 } };
    const angles = { flexion: 70, abduction: -15, twist: 25 };
    near(prepareScoreDecomposedJointRotation(basis, frame, undefined)(prepareJointToQuaternionOnBasis(basis, frame)(angles)).angles, angles);
  });

  test("pins flexion at the proximal gimbal, where it folds into twist", () => {
    // T(10) A(90) F(25): A(90) about y carries x to -z, so A F = R_{-z}(25) A
    // and the rotation is Rz(10 - 25) A(90).
    const basis: IAutoMovieJointAxes = { flexion: X, abduction: Y, twist: Z };
    const q = prepareJointToQuaternionOnBasis(basis)({ flexion: 25, abduction: 90, twist: 10 });
    near(prepareScoreDecomposedJointRotation(basis, undefined, undefined)(q).angles, { flexion: 0, abduction: 90, twist: -15 });
  });

  test("pins flexion at the singularity of a (y, z, x) basis", () => {
    // A quarter turn about +z is pure abduction on this basis.
    const read = prepareScoreDecomposedJointRotation({ flexion: Y, abduction: Z, twist: X }, undefined, undefined);
    near(read({ x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 }).angles, { flexion: 0, abduction: 90, twist: 0 });
  });

  test("reads 125 degrees of distal flexion on the chart its box admits", () => {
    // The principal distal chart keeps flexion within 90 degrees, so 125 about
    // +x reads as (55, 180, 180); the alternate (180 - f, a + 180, t + 180)
    // is (125, 0, 0) again.
    const basis: IAutoMovieJointAxes = { flexion: X, abduction: Y, twist: Z, twistPlacement: "distal" };
    const half: number = (125 * Math.PI) / 360;
    const turn = { x: Math.sin(half), y: 0, z: 0, w: Math.cos(half) };
    assert.ok(Math.abs(prepareScoreDecomposedJointRotation(basis, undefined, undefined)(turn).angles.flexion - 55) <= 1e-9);
    const box = (min: number, max: number) => ({ flexion: { min, max }, abduction: null, twist: null });
    near(prepareScoreDecomposedJointRotation(basis, undefined, { bone: "leftLowerArm", constraint: box(0, 140) })(turn).angles, { flexion: 125, abduction: 0, twist: 0 });
    // A reversed frame with neutral 20: clinical = 20 - 125 = -105.
    near(
      prepareScoreDecomposedJointRotation(basis, { flexion: { sign: -1, neutral: 20 } }, { bone: "leftLowerArm", constraint: box(-110, 20) })(turn).angles,
      { flexion: -105, abduction: 0, twist: 0 },
    );
  });

  test("scores the reading it returns against a box constraint", () => {
    const basis: IAutoMovieJointAxes = { flexion: X, abduction: Y, twist: Z };
    const read = prepareScoreDecomposedJointRotation(basis, undefined, {
      bone: "leftUpperArm",
      constraint: { flexion: { min: -90, max: 90 }, abduction: { min: -90, max: 90 }, twist: { min: -90, max: 90 } },
    });
    const score = read(prepareJointToQuaternionOnBasis(basis)({ flexion: 30, abduction: 20, twist: 40 }));
    assert.equal(score.overshoot, 0);
    near(score.angles, { flexion: 30, abduction: 20, twist: 40 });
  });
});
