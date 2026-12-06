import {
  AutoMovieEngineSwingTwistRange,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanArmGeometry,
} from "@automovie/interface";

import { HUMAN_ARM_CHART_SCALE } from "../../internal/arm-trajectory/kinematics/HUMAN_ARM_CHART_SCALE";
import { prepareClampHumanArmJoint } from "../../internal/arm-trajectory/kinematics/prepareClampHumanArmJoint";
import { prepareReadHumanArmJointRotation } from "../../internal/arm-trajectory/kinematics/prepareReadHumanArmJointRotation";

/**
 * An arm's coordinates.
 * Parameter setup: The arm.
 * Returns: The reader of the coordinates at its clinical triples.
 */
export function prepareEncodeHumanArm(
  setup: IAutoMovieMotionHumanArmGeometry.ISetup,
): (arm: IAutoMovieMotionHumanArmClearance.IArm) => number[] {
  const chart: ReturnType<typeof AutoMovieEngineSwingTwistRange.prepareChart> =
    AutoMovieEngineSwingTwistRange.prepareChart(
      setup.constraint.upper,
      setup.joint,
    );
  const upper: ReturnType<typeof prepareReadHumanArmJointRotation> =
    prepareReadHumanArmJointRotation(setup, setup.bones.upper);
  const lower: ReturnType<typeof prepareClampHumanArmJoint> =
    prepareClampHumanArmJoint(setup, setup.bones.lower);
  const hand: ReturnType<typeof prepareClampHumanArmJoint> =
    prepareClampHumanArmJoint(setup, setup.bones.hand);
  return (arm: IAutoMovieMotionHumanArmClearance.IArm): number[] => {
    const place: { x: number; y: number; twist: number } = chart(
      upper(arm.upper),
    );
    // An arm already past a range enters as it is shown, clamped.
    return [
      place.x * HUMAN_ARM_CHART_SCALE,
      place.y * HUMAN_ARM_CHART_SCALE,
      place.twist,
      ...lower(arm.lower),
      ...hand(arm.hand),
    ];
  };
}
