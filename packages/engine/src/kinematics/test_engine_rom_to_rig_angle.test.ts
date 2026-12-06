import {
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type { IAutoMovieAxisFrame } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/** Rounding of one subtract and divide. */
const ROUNDING: number = 1e-12;

/** A reversed axis whose clinical zero sits at rig angle 10 degrees. */
const FRAME: IAutoMovieAxisFrame = { sign: -1, neutral: 10 };

/**
 * `AutoMovieEngineKinematics.prepareToRigAngle` is the inverse of the clinical map: `(clinical - neutral) /
 * sign`.
 *
 * Scenarios:
 *
 * 1. Clinical -20 under sign -1, neutral 10 is (-20 - 10) / -1 = 30.
 * 2. No frame leaves the angle, and null stays null.
 * 3. The same frame also maps the neutral sample.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the inverse reversed-neutral conversion, identity cases and the prepared repeated reads.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares a reader for the reversed frame and another for an absent frame, then compares repeated degree and null samples.
 * @evidence contracts/development/testing.md#independent-expectations The fixture solves clinical = -rig + 10 at -20 and 10, yielding rig 30 and zero. The unframed 5 and null samples retain their input values.
 */
export function test_engine_rom_to_rig_angle(): void {
  const read = AutoMovieEngineKinematics.prepareToRigAngle(FRAME);
  const identity = AutoMovieEngineKinematics.prepareToRigAngle(undefined);
  TestValidator.predicate(
    "reversed axis and neutral",
    nclose(read(-20)!, 30, ROUNDING) &&
      nclose(read(10)!, 0, ROUNDING),
  );
  TestValidator.predicate(
    "identity and null",
    nclose(identity(5)!, 5, ROUNDING) &&
      read(null) === null &&
      identity(null) === null,
  );
}
