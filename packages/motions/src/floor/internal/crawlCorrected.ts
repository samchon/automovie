import { AutoMovieEngineRomTolerance } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";

import { AutoMovieMotionHumanArmTrajectory } from "../../compose/internal/AutoMovieMotionHumanArmTrajectory";
import { prepareHumanPostureCorrection } from "../../compose/internal/prepareHumanPostureCorrection";
import { HumanBalance } from "../../everyday/internal/HumanBalance";
import type { prepareBearingTrunkBalance } from "../../everyday/internal/prepareBearingTrunkBalance";

/*
 * The crawl's whole primitive with its trunk correction solved at its knots on
 * the crawl over its standing base and read from their trajectory
 * (`prepareHumanPostureCorrection`).
 * Parameter window: The trunk's balance window.
 * Parameter whole: The crawl's primitive over every channel.
 * Parameter adjust: The exact trunk correction.
 * Parameter standing: The standing posture the crawl's base holds.
 * Returns: The primitive with the correction read from its trajectory.
 */
export function crawlCorrected(
  window: NonNullable<IAutoMovieMotionHumanBalance.Window>,
  whole: IAutoMovieMotionHumanPrimitive,
  adjust: ReturnType<typeof prepareBearingTrunkBalance>,
  standing: IAutoMovieMotionHumanPosture,
): IAutoMovieMotionHumanPrimitive {
  // The base the crawl is written over holds its standing posture, so the
  // crawl at a second is its primitive over that posture.
  const trajectory: ReturnType<typeof prepareHumanPostureCorrection> =
    prepareHumanPostureCorrection(
      (seconds: number): IAutoMovieMotionHumanPosture =>
        whole.write(standing, seconds),
      window,
      [],
      (
        posture: IAutoMovieMotionHumanPosture,
        seconds: number,
      ): IAutoMovieMotionHumanPosture => adjust(posture, seconds),
      {
        root: HumanBalance.TOLERANCE,
        angle: AutoMovieEngineRomTolerance,
        step: AutoMovieMotionHumanArmTrajectory.STEP,
      },
    );
  return {
    ...whole,
    write: (
      ...args: Parameters<IAutoMovieMotionHumanPrimitive["write"]>
    ): IAutoMovieMotionHumanPosture => trajectory(whole.write(...args), args[1]),
  };
}
