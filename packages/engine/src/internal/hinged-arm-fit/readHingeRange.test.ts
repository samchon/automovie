import type { IAutoMovieJointAxes } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readHingeRange } from "./readHingeRange";

const BASIS: IAutoMovieJointAxes = {
  flexion: { x: 1, y: 0, z: 0 },
  abduction: { x: 0, y: 1, z: 0 },
  twist: { x: 0, y: 0, z: 1 },
};

describe("readHingeRange", (): void => {
  const chain = { upper: "leftUpperLeg", lower: "leftLowerLeg", effector: "leftFoot" } as const;

  test("converts clinical flexion bounds to ordered hinge radians accounting for rest-frame sign and zero offset", (): void => {
    // Reversed flexion sign (-1) with clinical zero +10°:
    // clinical(thetaDeg) = 10 - thetaDeg -> clinical [0, 130] maps to hinge [-120°, +10°]!
    const range = readHingeRange(
      {
        chain,
        restFrames: { leftLowerLeg: { flexion: { zero: 10, sign: -1 } } },
      },
      {
        lowerDomain: {
          bone: "leftLowerLeg",
          constraint: { flexion: { min: 0, max: 130 }, abduction: null, twist: null },
        },
      },
      BASIS,
      BASIS,
    )!;
    assert.ok(range !== null);
    assert.ok(Math.abs(range.min - (-120 * Math.PI) / 180) <= 1e-12);
    assert.ok(Math.abs(range.max - (10 * Math.PI) / 180) <= 1e-12);
  });

  test("returns null when flexion is unconstrained/immobile, hinge length vanishes, or axes disagree with basis", (): void => {
    assert.equal(
      readHingeRange(
        { chain },
        { lowerDomain: { bone: "leftLowerLeg", constraint: null } },
        BASIS,
        BASIS,
      ),
      null,
    );
    assert.equal(
      readHingeRange(
        { chain },
        {
          lowerDomain: {
            bone: "leftLowerLeg",
            constraint: { flexion: { min: 0, max: 90 }, abduction: null, twist: null },
          },
        },
        { ...BASIS, flexion: { x: 0, y: 0, z: 0 } },
        BASIS,
      ),
      null,
    );
    // Hinge pointing along basis.abduction produces zero flexion slope on basis!
    assert.equal(
      readHingeRange(
        { chain },
        {
          lowerDomain: {
            bone: "leftLowerLeg",
            constraint: { flexion: { min: 0, max: 90 }, abduction: null, twist: null },
          },
        },
        { ...BASIS, flexion: { x: 0, y: 1, z: 0 } },
        BASIS,
      ),
      null,
    );
  });
});
