import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IWalkLegLegs } from "./IWalkLegLegs";
import { prepareWalkLegTrailing } from "./prepareWalkLegTrailing";

/** Rounding of a few trigonometric products, degrees. */
const ROUNDING: number = 1e-9;

/**
 * Rounding of a straight knee, degrees: `acos` at 1 keeps only half the
 * digits of its argument, so a cosine one rounding off 1 reads about a
 * microdegree.
 */
const STRAIGHT: number = 1e-5;

describe("prepareWalkLegTrailing", () => {
  // 0.4 m thighs and shanks; the trail is the hip-to-ankle line's angle back
  // from vertical in the pelvis's sagittal plane, less the knee's bend.
  const legs: IWalkLegLegs = { measure: { thigh: 0.4, shank: 0.4 } };
  const trailing = prepareWalkLegTrailing(legs);
  const hip: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const back: number = (30 * Math.PI) / 180;

  test("reads a straight leg under the hip as no trail", () => {
    assert.ok(Math.abs(trailing(0)(hip, { x: 0, y: 0.2, z: 0 })) <= STRAIGHT);
  });

  test("reads an ankle 30 degrees behind as 30 in any pelvis heading", () => {
    const facingZ: number = trailing(0)(hip, {
      x: 0,
      y: 1 - 0.8 * Math.cos(back),
      z: -0.8 * Math.sin(back),
    });
    const facingX: number = trailing(90)(hip, {
      x: -0.8 * Math.sin(back),
      y: 1 - 0.8 * Math.cos(back),
      z: 0,
    });
    assert.ok(Math.abs(facingZ - 30) <= STRAIGHT);
    assert.ok(Math.abs(facingX - 30) <= STRAIGHT);
  });

  test("brings the thigh forward by the knee's bend", () => {
    // The ankle 0.4 m under the hip makes an equilateral triangle: the knee
    // folds 60 degrees and the thigh trails -60.
    assert.ok(Math.abs(trailing(0)(hip, { x: 0, y: 0.6, z: 0 }) + 60) <= ROUNDING);
  });
});
