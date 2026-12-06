import type { IAutoMovieJointAxes, IAutoMovieJointConstraint, IAutoMovieSwivelArcs, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareDistalEndSwivelReadings } from "./prepareDistalEndSwivelReadings";

// A right-handed basis whose twist is +z.
const BASIS: IAutoMovieJointAxes = { flexion: { x: 1, y: 0, z: 0 }, abduction: { x: 0, y: 1, z: 0 }, twist: { x: 0, y: 0, z: 1 } };
const Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
const R: number = Math.PI / 180;

// The distal end circles +z at 60 degrees: (sin 60 cos s, sin 60 sin s, cos 60).
function circle(swivel: number): IAutoMovieVector3 {
  return { x: Math.sin(60 * R) * Math.cos(swivel * R), y: Math.sin(60 * R) * Math.sin(swivel * R), z: Math.cos(60 * R) };
}

const HINGE: IAutoMovieJointConstraint = { flexion: { min: -30, max: 30 }, abduction: { min: -20, max: 40 }, twist: null };

function near(actual: IAutoMovieSwivelArcs.ISinusoid, [a, b, c]: [number, number, number]): void {
  for (const [value, expected] of [[actual.a, a], [actual.b, b], [actual.c, c]] as const)
    assert.ok(Math.abs(value - expected) <= 1e-12, `received ${JSON.stringify(actual)}, expected ${[a, b, c]}`);
}

describe("prepareDistalEndSwivelReadings", () => {
  test("reads the end's direction along each clinical axis as a sinusoid of the swivel", () => {
    const reader = prepareDistalEndSwivelReadings({ basis: BASIS, constraint: HINGE, axis: Z })!;
    assert.equal(reader.sense, 1);
    assert.deepEqual(reader.flexion, [-30, 30]);
    assert.deepEqual(reader.abduction, [-20, 40]);
    const { onFlexion, onAbduction, onTwist } = reader.read(circle);
    near(onFlexion, [0, Math.sin(60 * R), 0]);
    near(onAbduction, [0, 0, Math.sin(60 * R)]);
    near(onTwist, [Math.cos(60 * R), 0, 0]);
  });

  test("reverses the readings for an axis against the twist", () => {
    const reader = prepareDistalEndSwivelReadings({ basis: BASIS, constraint: HINGE, axis: { x: 0, y: 0, z: -1 } })!;
    assert.equal(reader.sense, -1);
    const { onFlexion, onTwist } = reader.read(circle);
    near(onFlexion, [0, -Math.sin(60 * R), 0]);
    near(onTwist, [-Math.cos(60 * R), 0, 0]);
  });

  test("takes the twist by the basis handedness", () => {
    // A left-handed basis turns its declared -z twist to +z.
    const reader = prepareDistalEndSwivelReadings({ basis: { ...BASIS, twist: { x: 0, y: 0, z: -1 } }, constraint: HINGE, axis: Z })!;
    assert.equal(reader.sense, 1);
    near(reader.read(circle).onTwist, [Math.cos(60 * R), 0, 0]);
  });

  test("converts the clinical ranges into rig degrees through the frame", () => {
    const reader = prepareDistalEndSwivelReadings({ basis: BASIS, frame: { abduction: { sign: -1, neutral: 0 } }, constraint: HINGE, axis: Z })!;
    assert.deepEqual(reader.abduction, [-40, 20]);
    assert.equal(prepareDistalEndSwivelReadings({ basis: BASIS, constraint: { ...HINGE, abduction: null, flexion: null }, axis: Z })!.abduction, null);
  });

  test("has no reader for a joint the closed form does not cover", () => {
    for (const props of [
      { basis: BASIS, constraint: null, axis: Z },
      { basis: BASIS, constraint: { ...HINGE, twist: { min: -10, max: 10 } }, axis: Z },
      { basis: BASIS, constraint: { ...HINGE, swingTwist: { twist: { min: -10, max: 10 } } }, axis: Z },
      { basis: { ...BASIS, twistPlacement: "distal" as const }, constraint: HINGE, axis: Z },
      { basis: { ...BASIS, rotationOrder: "flexion-abduction-twist" as const }, constraint: HINGE, axis: Z },
      { basis: BASIS, constraint: HINGE, axis: { x: 1, y: 0, z: 0 } },
      { basis: BASIS, constraint: { ...HINGE, abduction: { min: -100, max: 40 } }, axis: Z },
      { basis: BASIS, constraint: { ...HINGE, flexion: { min: -100, max: 100 } }, axis: Z },
    ])
      assert.equal(prepareDistalEndSwivelReadings(props), null);
  });
});
