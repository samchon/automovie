import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieQuaternion } from "@automovie/interface";
import { AutoMovieMotionHumanPose } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { makeRng } from "../../../../tooling/test-runner/src/support/engine/makeRng";
import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";

/**
 * Reading a whole-body rotation back as yaw, pitch and roll gives angles that
 * compose to the same rotation, at the chart's singular pitch too.
 *
 * Scenarios:
 *
 * 1. At pitch exactly -90 and +90 degrees (a body on its back or face down),
 *    for yaws and rolls around the circle, the read angles compose back to the
 *    rotation, the roll reads 0 and the yaw takes the whole turn about the
 *    vertical.
 * 2. At pitches 1e-3 degrees from the quarter turn, where the forward axis
 *    still leaves the vertical by far more than its rounding, the read angles
 *    compose back to the rotation.
 * 3. Over 64 seeded rotations away from the singularity, the read angles
 *    compose back to the rotation.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the singular pitch, its neighbourhood and the general case.
 * @evidence contracts/development/testing.md#behavioral-verification The checks read rotations through the heading owner and compose the angles back through it.
 * @evidence contracts/development/testing.md#independent-expectations The expected rotation is the one read, compared up to sign; at the singular pitch only the yaw-roll difference is defined, so the roll is expected at zero.
 */
export function test_motions_posture_heading_gimbal(): void {
  // Composition in binary64: a few units in the last place per product.
  const eps: number = 1e-9;
  function roundTrip(rotation: IAutoMovieQuaternion): boolean {
    return qclose(
      AutoMovieMotionHumanPose.heading(
        AutoMovieMotionHumanPose.angles(rotation),
      ),
      rotation,
      eps,
    );
  }
  let singular: boolean = true;
  for (const pitch of [-90, 90])
    for (const yaw of [-170, -60, 0, 45, 120])
      for (const roll of [-150, 0, 30, 90]) {
        const rotation: IAutoMovieQuaternion = AutoMovieMotionHumanPose.heading(
          {
            yaw,
            pitch,
            roll,
          },
        );
        singular &&=
          roundTrip(rotation) &&
          AutoMovieMotionHumanPose.angles(rotation).roll === 0;
      }
  TestValidator.predicate(
    "a quarter-turn pitch reads back to the same rotation",
    singular,
  );

  let near: boolean = true;
  for (const pitch of [-90 + 1e-3, 90 - 1e-3])
    for (const yaw of [-60, 120])
      near &&= roundTrip(
        AutoMovieMotionHumanPose.heading({ yaw, pitch, roll: 25 }),
      );
  TestValidator.predicate(
    "a pitch beside the quarter turn reads back to the same rotation",
    near,
  );

  const random: () => number = makeRng(4329);
  let general: boolean = true;
  for (let i: number = 0; i < 64; ++i) {
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize({
      x: random() - 0.5,
      y: random() - 0.5,
      z: random() - 0.5,
      w: random() - 0.5,
    });
    general &&= roundTrip(rotation);
  }
  TestValidator.predicate("seeded rotations read back", general);
}
