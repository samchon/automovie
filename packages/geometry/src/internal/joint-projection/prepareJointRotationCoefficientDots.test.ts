import { AutoMovieGeometryKinematicsOperations } from "../../operations/AutoMovieGeometryKinematicsOperations";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieJointPose, IAutoMovieQuaternion } from "@automovie/interface";

import type { IProps } from "./IProps";
import { prepareJointRotationCoefficientDots } from "./prepareJointRotationCoefficientDots";

const DEFAULT_JOINT_AXES = AutoMovieGeometryKinematicsOperations.DEFAULT_JOINT_AXES;

const H: number = Math.SQRT1_2;
const REST: IAutoMovieJointPose = { bone: "leftUpperArm", flexion: 0, abduction: 0, twist: 0 };
// Flexion turns about +x, abduction about +z and twist about +y, composed in that order.
const PROPS: IProps = {
  basis: DEFAULT_JOINT_AXES,
  frame: undefined,
  immobile: [],
  mobile: ["twist"],
  fixed: REST,
  order: ["flexion", "abduction", "twist"],
};

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= 1e-12, `received ${actual}, expected ${expected}`);
}

function q(x: number, y: number, z: number, w: number): IAutoMovieQuaternion {
  return { x, y, z, w };
}

describe("prepareJointRotationCoefficientDots", () => {
  test("dots a target with the rest and the mobile axis coefficients", () => {
    // q(t) = cos(t/2) 1 + sin(t/2) y: the coefficients are the identity and the pure +y.
    const dots = prepareJointRotationCoefficientDots(PROPS)(REST);
    const target: IAutoMovieQuaternion = q(1, 2, 3, 4);
    near(dots[0]!(target), 4);
    near(dots[1]!(target), 2);
    near(dots[2]!(target), 0);
    near(dots[3]!(target), 0);
  });

  test("multiplies the fixed coordinates' turns into each coefficient in order", () => {
    // R_x(90) = (H, 0, 0, H); R_x(90) y = (0, H, H, 0).
    const dots = prepareJointRotationCoefficientDots({ ...PROPS, fixed: { ...REST, flexion: 90 } })(REST);
    near(dots[0]!(q(1, 0, 0, 1)), 2 * H);
    near(dots[1]!(q(0, 1, 1, 0)), 2 * H);
    near(dots[1]!(q(1, 0, 0, 1)), 0);
  });

  test("gives a pair of mobile axes their cross coefficient", () => {
    // Flexion then twist: x, y and x y = z.
    const dots = prepareJointRotationCoefficientDots({ ...PROPS, mobile: ["flexion", "twist"] })(REST);
    near(dots[1]!(q(1, 0, 0, 0)), 1);
    near(dots[2]!(q(0, 1, 0, 0)), 1);
    near(dots[3]!(q(0, 0, 1, 0)), 1);
  });

  test("rests an immobile fixed coordinate the reference leaves null", () => {
    const read = prepareJointRotationCoefficientDots({ ...PROPS, immobile: ["flexion"], fixed: { ...REST, flexion: 90 } });
    near(read(REST)[0]!(q(0, 0, 0, 1)), H);
    near(read({ ...REST, flexion: null })[0]!(q(0, 0, 0, 1)), 1);
  });

  test("solves swivels only for a pair of mobile axes", () => {
    assert.equal(prepareJointRotationCoefficientDots(PROPS).swivels(REST, q(0, 0, 0, 1), q(0, 0, 0, 1)), null);
  });

  test("fillMatrix matches dots[0,2,1,3] bit-for-bit including -0 and nullable immobile axes", () => {
    const out: Float64Array = new Float64Array(4);
    for (const props of [
      PROPS,
      { ...PROPS, mobile: ["flexion", "twist"] as const, fixed: { ...REST, abduction: 37.5 } },
      { ...PROPS, immobile: ["flexion"] as const, fixed: { ...REST, flexion: 90 } },
    ]) {
      const read = prepareJointRotationCoefficientDots(props);
      for (const ref of [REST, { ...REST, flexion: null }]) {
        const dots = read(ref);
        for (const target of [
          q(0.25, -0.5, 0.75, -0.35),
          q(-0, -0, -0, -0),
          q(0, -0, 1, -0),
        ]) {
          read.fillMatrix(ref.flexion, ref.abduction, ref.twist, target.x, target.y, target.z, target.w, out);
          assert.ok(Object.is(out[0], dots[0]!(target)));
          assert.ok(Object.is(out[1], dots[2]!(target)));
          assert.ok(Object.is(out[2], dots[1]!(target)));
          assert.ok(Object.is(out[3], dots[3]!(target)));
        }
      }
    }
  });
});
