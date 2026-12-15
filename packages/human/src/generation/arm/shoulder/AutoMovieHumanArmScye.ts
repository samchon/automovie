import type {
  IAutoMovieHumanArmScye,
  IAutoMovieHumanBodyCalibration,
} from "@automovie/interface";

import { HUMAN_ARM_SCYE_STEP } from "../../../internal/arm/arm-scye/HUMAN_ARM_SCYE_STEP";
import { humanArmScyeOf } from "../../../internal/arm/arm-scye/humanArmScyeOf";

/**
 * The arm's scye: its arc of the shoulder ring, the bottom layer of the
 * shoulders' chain `upper` between the anterior and posterior axillary guides,
 * as the arm reads it in the left frame. The trunk owns the ring (the event
 * `upper` down, split `arm.<side>`) and publishes it here with its jet down
 * across the ring, which the arm's root strip copies.
 */
export namespace AutoMovieHumanArmScye {
  /**
   * Step of the one-sided differences of the shoulders' chain at its bottom
   * ring, calibration mm: three steps span under a millimetre, well inside the
   * chain's last station span, where its station spline is one cubic.
   */
  export const STEP = HUMAN_ARM_SCYE_STEP;

  /**
   * The arc of a side.
   *
   * @param calibration Calibration holding `upper` and its event.
   * @param side Side.
   * @returns The ring in the left frame.
   */
  export function of(
    calibration: IAutoMovieHumanBodyCalibration,
    side: "left" | "right",
  ): IAutoMovieHumanArmScye.IRing {
    return humanArmScyeOf(calibration, side);
  }
}
