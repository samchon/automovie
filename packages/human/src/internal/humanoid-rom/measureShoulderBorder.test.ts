import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { clinicalTurn } from "../figure-rig/clinicalTurn";
import { DEFAULT_HUMANOID_ROM } from "./DEFAULT_HUMANOID_ROM";
import { prepareLimbReach } from "./prepareLimbReach";

type Arm = "leftUpperArm" | "rightUpperArm";

/** How far an arm points past its limit, degrees, and 0 inside. All angles are 0 for the hanging arm. */
function past(bone: Arm, flexion: number, abduction: number): number {
  const { axes, border, reach } = DEFAULT_HUMANOID_ROM[bone]!.swingTwist!;
  const limit = prepareLimbReach({ axes: axes!, border: border!, reach });
  return Math.max(0, limit.past(
    AutoMovieGeometryQuaternion.rotateVector(clinicalTurn(bone, { flexion, abduction, twist: 0 }), limit.along)));
}

/**
 * Each expected answer follows from Chen's pole (Table 3.1) and Equations 3.6.1
 * and 3.6.2 with the mean and variance rows of Table 3.3, evaluated for the
 * direction of the arm in the torso's axes of Fig. 3.2 without this package.
 */
describe("measureShoulderBorder", (): void => {
  for (const bone of ["leftUpperArm", "rightUpperArm"] as const) {
    test(`admits the hanging, walking and reaching arm of the ${bone}`, (): void => {
      const poses: readonly (readonly [flexion: number, abduction: number])[] = [
        // Straight down is 79.1 degrees from the pole, and the boundary lies at 82.5.
        [0, 0],
        // Back by 24, the swing of a walk, is 91.8 from the pole of 96.1.
        [-5, 0], [-15, 0], [-24, 0], [-50, 0], [-60, 0],
        [8, 0], [48.9, 10.6], [90, 0], [0, 90],
        // Straight up is 100.9 from the pole of 106.3.
        [0, 180],
      ];
      for (const [flexion, abduction] of poses)
        assert.equal(past(bone, flexion, abduction), 0, `flexion ${flexion}, abduction ${abduction}`);
    });

    test(`refuses the ${bone} that hangs into the trunk`, (): void => {
      // The boundary lies between 3.25 and 3.5 degrees inward of the hanging arm.
      assert.equal(past(bone, 0, -3.2), 0);
      for (const [abduction, least] of [[-5, 1.5], [-20, 14]] as const)
        assert.ok(past(bone, 0, abduction) > least, `abduction ${abduction} is ${past(bone, 0, abduction)} past`);
    });
  }
});
