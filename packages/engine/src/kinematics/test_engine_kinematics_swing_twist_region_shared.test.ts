import {
  AutoMovieEngineDefaultHumanoidRom,
  AutoMovieEngineHumanoidJointAxes,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineSwingTwistBasis,
  AutoMovieEngineSwingTwistRange,
} from "@automovie/engine";
import type {
  IAutoMovieJointConstraint,
  IAutoMovieJointRotationFrame,
  IAutoMoviePreparedJointRotationFrame,
  IAutoMovieSwingTwistBasis,
} from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

/**
 * The default humanoid preparations share a region. A custom constraint
 * prepares the radius table in its own input frame.
 *
 * Scenarios:
 *
 * 1. The default shoulder prepared from the canonical records and from its
 *    humanoid bone name shares one region.
 * 2. A custom shoulder capped at 60 degrees uses its prepared swing basis.
 *    Its region carries the custom constraint and no ray exceeds the cap.
 */
export function test_engine_kinematics_swing_twist_region_shared(): void {
  const constraint: IAutoMovieJointConstraint =
    AutoMovieEngineDefaultHumanoidRom.leftUpperArm!;
  const joint: IAutoMovieJointRotationFrame = {
    axes: AutoMovieEngineHumanoidJointAxes.leftUpperArm!,
    frame: AutoMovieEngineHumanoidRestFrame.leftUpperArm,
  };
  const swing: IAutoMovieSwingTwistBasis.IBasis =
    AutoMovieEngineSwingTwistBasis.of(joint.axes);
  const capped: IAutoMovieJointConstraint = {
    ...constraint,
    swingTwist: { ...constraint.swingTwist!, reach: 60 },
  };
  const narrowed: IAutoMoviePreparedJointRotationFrame =
    AutoMovieEngineSwingTwistRange.prepare(
      "leftUpperArm",
      { ...joint, swing },
      capped,
    );
  const canonical: IAutoMoviePreparedJointRotationFrame =
    AutoMovieEngineSwingTwistRange.prepare("leftUpperArm", joint, constraint);
  assert.ok(
    AutoMovieEngineSwingTwistRange.humanoid("leftUpperArm", constraint)
    ?.region === canonical.region,
    "both default preparations share one region",
  );
  assert.ok(narrowed.swing === swing, "custom preparation keeps the supplied basis");
  assert.ok(
    narrowed.region.constraint === capped,
    "the capped region carries the custom constraint",
  );
  assert.ok(
    narrowed.region.table.every((radius: number): boolean => radius <= 60),
    "the custom reach cap applies to every ray",
  );
  assert.ok(
    canonical.region.greatest > 60,
    "the default constraint reaches farther than the custom cap",
  );
}
