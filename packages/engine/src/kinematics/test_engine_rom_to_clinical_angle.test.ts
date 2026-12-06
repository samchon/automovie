import {
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type { IAutoMovieAxisFrame } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/** Rounding of one multiply and add. */
const ROUNDING: number = 1e-12;

/** A reversed axis whose clinical zero sits at rig angle 10 degrees. */
const FRAME: IAutoMovieAxisFrame = { sign: -1, neutral: 10 };

/**
 * `AutoMovieEngineKinematics.prepareToClinicalAngle` maps a rig angle to the clinical one: `sign * rig +
 * neutral`, with null staying null and no frame meaning identity.
 *
 * Scenarios:
 *
 * 1. Rig 30 under sign -1, neutral 10 is -30 + 10 = -20.
 * 2. No frame leaves the angle, and null stays null.
 * 3. The same frame also maps the neutral sample.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the reversed neutral frame, missing frame, null angle and prepared repeated reads.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares a reader for the reversed frame and another for an absent frame, then compares repeated degree and null samples.
 * @evidence contracts/development/testing.md#independent-expectations Clinical angle is -rig plus 10 in the supplied frame. Rig 30 therefore maps to -20 and rig zero maps to 10. The unframed and null samples exercise identity cases.
 */
export function test_engine_rom_to_clinical_angle(): void {
  const read = AutoMovieEngineKinematics.prepareToClinicalAngle(FRAME);
  const identity = AutoMovieEngineKinematics.prepareToClinicalAngle(undefined);
  TestValidator.predicate(
    "reversed axis and neutral",
    nclose(read(30)!, -20, ROUNDING) &&
      nclose(read(0)!, 10, ROUNDING),
  );
  TestValidator.predicate(
    "identity and null",
    nclose(identity(5)!, 5, ROUNDING) &&
      read(null) === null &&
      identity(null) === null,
  );
}
