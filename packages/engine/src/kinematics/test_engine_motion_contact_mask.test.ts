import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionPlanting,
} from "@automovie/engine";
import type { IAutoMovieContactMask } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { throwsError } from "../../../../tooling/test-runner/src/support/throwsError";

/**
 * `prepareContactMask` marks each sample in which the effector is at or below the
 * ground plus a tolerance.
 *
 * Scenarios:
 *
 * 1. Over flat ground at 0 with tolerance 0.05, heights 0.04, 0.05 and 0.06 give
 *    contact, contact, no contact.
 * 2. A frame without the effector is not in contact.
 * 3. A negative tolerance is refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the contact threshold and its equality case, missing effector, and invalid tolerance.
 * @evidence contracts/development/testing.md#behavioral-verification Calls `contactMask` with typed effector frames, flat ground, and explicit tolerances. It checks the whole returned mask and the diagnostic for a negative tolerance.
 * @evidence contracts/development/testing.md#independent-expectations With a ground height of 0 m and tolerance 0.05 m, 0.04 and 0.05 m qualify and 0.06 m does not. A missing left foot produces false because the frame contains no point to compare.
 */
export function test_engine_motion_contact_mask(): void {
  const contact: ReturnType<typeof AutoMovieEngineMotionPlanting.prepareContactMask> =
    AutoMovieEngineMotionPlanting.prepareContactMask({
      effector: "leftFoot",
      groundAt: (): number => 0,
      tolerance: 0.05,
    });
  TestValidator.equals(
    "against the tolerance",
    contact([leftFoot(0.04), leftFoot(0.05), leftFoot(0.06), []]),
    [true, true, false, false],
  );
  TestValidator.predicate(
    "a negative tolerance",
    throwsError(
      () =>
        AutoMovieEngineMotionPlanting.prepareContactMask({
          effector: "leftFoot",
          groundAt: (): number => 0,
          tolerance: -1,
        }),
      "non-negative",
    ),
  );
}

/** A foot position at a height. */
function leftFoot(y: number): IAutoMovieContactMask.IResolvedPosition[] {
  const bones: IAutoMovieContactMask.IResolvedPosition[] = [];
  bones[AutoMovieEngineBoneIndex.leftFoot] = {
    worldPosition: { x: 0, y, z: 0 },
  };
  return bones;
}
