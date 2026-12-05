import {
  AutoMovieEngineRomTolerance,
  AutoMovieEngineSwingTwistRange,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { HUMAN_ARM_CHART_SCALE } from "../../internal/arm-trajectory/kinematics/HUMAN_ARM_CHART_SCALE";

/**
 * The shoulder's articulation at coordinates. The chart is one to one up to
 * the rest direction's antipode, where a direction has no azimuth, so a place
 * whose swing would reach it is drawn back along its azimuth to a swing the
 * joints' resolution (`AutoMovieEngineRomTolerance`) short of 180 degrees;
 * every rotation an arm can show lies inside, so an arm's coordinates
 * (`encodeHumanArm`) read back
 * as the arm itself.
 * Parameter setup: The arm.
 * Returns: The reader of the shoulder's rotation from its rest at coordinates.
 */
export function prepareSolveHumanArmShoulder(
  setup: IAutoMovieMotionHumanArmGeometry.ISetup,
): (c: readonly number[]) => IAutoMovieQuaternion {
  const joint: IAutoMovieMotionHumanArmGeometry.ISetup["joint"] = setup.joint;
  const radius = AutoMovieEngineSwingTwistRange.prepareRadius(joint);
  const placed = AutoMovieEngineSwingTwistRange.preparePlaced(joint);
  return (c: readonly number[]): IAutoMovieQuaternion => {
    const k: number = Math.hypot(c[0]!, c[1]!) / HUMAN_ARM_CHART_SCALE;
    const most: number =
      (180 - AutoMovieEngineRomTolerance) /
      radius(
        k > 0 ? (Math.atan2(c[1]!, c[0]!) * 180) / Math.PI : 0,
      );
    const scale: number = k > most ? most / k : 1;
    return placed({
      x: (c[0]! * scale) / HUMAN_ARM_CHART_SCALE,
      y: (c[1]! * scale) / HUMAN_ARM_CHART_SCALE,
      twist: c[2]!,
    });
  };
}
