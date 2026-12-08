import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { HUMAN_ARM_CHART_SCALE } from "../../internal/arm-trajectory/kinematics/HUMAN_ARM_CHART_SCALE";
import { prepareHumanArmChart } from "./prepareHumanArmChart";

/**
 * The shoulder's articulation at coordinates, through the shoulder's planning
 * chart (`prepareHumanArmChart`). The chart is one to one over the range; a
 * place beyond it is drawn back along its azimuth to the farthest swing the
 * joints' resolution (`AutoMovieEngineRomTolerance`) admits short of either
 * chart's singular direction, so every rotation an arm can show lies inside and
 * an arm's coordinates (`encodeHumanArm`) read back as the arm itself.
 * Parameter setup: The arm.
 * Returns: The reader of the shoulder's rotation from its rest at coordinates.
 */
export function prepareSolveHumanArmShoulder(
  setup: IAutoMovieMotionHumanArmGeometry.ISetup,
): (c: readonly number[]) => IAutoMovieQuaternion {
  const place = prepareHumanArmChart(setup).place;
  return (c: readonly number[]): IAutoMovieQuaternion =>
    place({
      x: c[0]! / HUMAN_ARM_CHART_SCALE,
      y: c[1]! / HUMAN_ARM_CHART_SCALE,
      twist: c[2]!,
    });
}
