import { nclose } from "@automovie/config";
import type { AutoMovieVector3Tuple, IAutoMovieHumanShoulderJoint } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { humanShoulderJointOf } from "./humanShoulderJointOf";

describe("humanShoulderJointOf", () => {
  test("places the two sides independently in a level and a sloping shoulder frame", (): void => {
    const left: IAutoMovieHumanShoulderJoint.IPlacement =
      humanShoulderJointOf([8, 1400, 180], [1, 1400, 60], 1, 1);
    const right: IAutoMovieHumanShoulderJoint.IPlacement =
      humanShoulderJointOf([8, 1400, -180], [1, 1490, -60], 1, -1);
    // Campbell et al. (2009), doi:10.1016/j.jbiomech.2009.03.039.
    // The level side reflects the generic medial 6 mm. The other chord
    // forms a 3:4:5 triangle. The 49 mm drop contributes 39.2 down and
    // 29.4 inward, the 6 mm medial shift 3.6 up and 4.8 inward.
    point(left.centre, [20, 1351, 174]);
    point(right.centre, [20, 1364.4, -145.8]);
    assert.ok(nclose(left.projection, 49, 0));
    assert.ok(nclose(right.projection, 35.6, ROUNDING));
  });

  test("the same breadth and height leave the anterior pivot coordinate undetermined", (): void => {
    const neck: AutoMovieVector3Tuple = [0, 2800, 120];
    // Two calibration units per mm. Translating the unmeasured acromial
    // AP coordinate leaves every frontal measurement and projection fixed.
    const first: IAutoMovieHumanShoulderJoint.IPlacement =
      humanShoulderJointOf([0, 2800, 360], neck, 2);
    const second: IAutoMovieHumanShoulderJoint.IPlacement =
      humanShoulderJointOf([30, 2800, 360], neck, 2);
    point(first.centre, [24, 2702, 348]);
    point(second.centre, [54, 2702, 348]);
    assert.ok(nclose(first.projection, second.projection, 0));
  });

  const shoulder: AutoMovieVector3Tuple = [0, 1400, 180];
  const support: AutoMovieVector3Tuple = [0, 1450, 60];
  const invalid: readonly [string, AutoMovieVector3Tuple, AutoMovieVector3Tuple, number][] = [
    ["nonfinite origin", [NaN, 1400, 180], support, 1],
    ["nonfinite neck support", shoulder, [0, Infinity, 60], 1],
    ["nonfinite calibration", shoulder, support, Infinity],
    ["undefined calibration", shoulder, support, NaN],
    ["overflowing chord", [0, Number.MAX_VALUE, 180], [0, -Number.MAX_VALUE, 60], 1],
    ["overflowing transfer", shoulder, support, Number.MAX_VALUE],
  ];
  for (const [name, acromion, neck, scale] of invalid)
    test(`refuses ${name}`, (): void => {
      assert.throws(
        (): IAutoMovieHumanShoulderJoint.IPlacement => humanShoulderJointOf(acromion, neck, scale),
        /Shoulder/,
      );
    });
});

// A few binary64 operations at coordinates below 3000 calibration mm.
const ROUNDING: number = 1e-12;

function point(actual: AutoMovieVector3Tuple, expected: AutoMovieVector3Tuple): void {
  for (let i: number = 0; i < 3; ++i)
    assert.ok(nclose(actual[i]!, expected[i]!, ROUNDING));
}
