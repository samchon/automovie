import type { IAutoMovieJointAxes, IAutoMovieJointConstraint, IAutoMovieSwivelArcs, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareDistalEndSwivelArcs } from "./prepareDistalEndSwivelArcs";

// A right-handed basis whose twist is +z.
const BASIS: IAutoMovieJointAxes = { flexion: { x: 1, y: 0, z: 0 }, abduction: { x: 0, y: 1, z: 0 }, twist: { x: 0, y: 0, z: 1 } };
const Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
const R: number = Math.PI / 180;

// The distal end circles +z at 60 degrees: (sin 60 cos s, sin 60 sin s, cos 60).
function circle(swivel: number): IAutoMovieVector3 {
  return { x: Math.sin(60 * R) * Math.cos(swivel * R), y: Math.sin(60 * R) * Math.sin(swivel * R), z: Math.cos(60 * R) };
}

// Whether a refused set holds the swivel, degrees; the union lists each arc on three turns.
function refuses(arcs: IAutoMovieSwivelArcs.IArc[] | "all" | null, degrees: number): boolean {
  return arcs === "all" || (arcs !== null && arcs.some(({ from, to }: IAutoMovieSwivelArcs.IArc): boolean => from <= degrees && degrees <= to));
}

const FREE: IAutoMovieJointConstraint = { flexion: null, abduction: null, twist: null };

describe("prepareDistalEndSwivelArcs", () => {
  test("refuses the swivels whose flexion meridian leaves its range", () => {
    // atan2(sin 60 sin s, cos 60) passes 30 degrees where sin s exceeds 1/3.
    const refused = prepareDistalEndSwivelArcs({ basis: BASIS, constraint: { ...FREE, flexion: { min: -30, max: 30 } }, axis: Z, margin: 0 })(circle);
    for (const degrees of [30, 90, 150, 210, 270, 330]) assert.equal(refuses(refused, degrees), true, `swivel ${degrees}`);
    for (const degrees of [0, 10, 170, 180, 190, 350]) assert.equal(refuses(refused, degrees), false, `swivel ${degrees}`);
  });

  test("refuses the swivels whose abduction band is left", () => {
    // asin(-sin 60 cos s) leaves [-20, 20] where |cos s| exceeds sin 20 / sin 60.
    const refused = prepareDistalEndSwivelArcs({ basis: BASIS, constraint: { ...FREE, abduction: { min: -20, max: 20 } }, axis: Z, margin: 0 })(circle);
    for (const degrees of [0, 30, 150, 180, 330]) assert.equal(refuses(refused, degrees), true, `swivel ${degrees}`);
    for (const degrees of [90, 270]) assert.equal(refuses(refused, degrees), false, `swivel ${degrees}`);
  });

  test("refuses every swivel of an end that stays outside the band", () => {
    const refused = prepareDistalEndSwivelArcs({ basis: BASIS, constraint: { ...FREE, abduction: { min: -20, max: 20 } }, axis: Z, margin: 0 })(
      (): IAutoMovieVector3 => ({ x: 1, y: 0, z: 0 }),
    );
    assert.equal(refused, "all");
  });

  test("admits a refusal that stays within the margin", () => {
    const constraint: IAutoMovieJointConstraint = { ...FREE, flexion: { min: -30, max: 30 } };
    // At 25 degrees, 0.75 sin 25 - 0.25 = 0.067.
    assert.equal(refuses(prepareDistalEndSwivelArcs({ basis: BASIS, constraint, axis: Z, margin: 0 })(circle), 25), true);
    assert.equal(refuses(prepareDistalEndSwivelArcs({ basis: BASIS, constraint, axis: Z, margin: 0.1 })(circle), 25), false);
  });

  test("has no arcs for a joint without a reader", () => {
    assert.equal(prepareDistalEndSwivelArcs({ basis: BASIS, constraint: null, axis: Z, margin: 0 })(circle), null);
  });
});
