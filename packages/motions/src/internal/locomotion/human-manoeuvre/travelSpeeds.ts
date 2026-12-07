import { AutoMovieEngineGravity } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanEnsemble,
  IAutoMovieMotionHumanManoeuvre,
} from "@automovie/interface";

import { RUN_GAITS } from "../../gait-admission/RUN_GAITS";
import { WALK_FROUDE } from "../../gait-admission/WALK_FROUDE";
import { HUMAN_GAIT_DOUBLE } from "../HUMAN_GAIT_DOUBLE";
import { HUMAN_GAIT_MARCH } from "../HUMAN_GAIT_MARCH";
import type { ITravelSpeedsDrill } from "./ITravelSpeedsDrill";

/**
 * Each member's speed in the manoeuvre's travel at its leg length, m/s: the
 * walk's or the run's Froude speed, or the drill's step times its cadence.
 */
export function travelSpeeds(
  members: readonly IAutoMovieMotionHumanEnsemble.IMember[],
  manoeuvre: IAutoMovieMotionHumanManoeuvre,
): number[] {
  return members.map((m: IAutoMovieMotionHumanEnsemble.IMember): number => {
    const l: number = m.body.measure.hipHeight;
    if (manoeuvre.gait === "walk")
      return Math.sqrt(
        WALK_FROUDE.normal * AutoMovieEngineGravity.STANDARD * l,
      );
    if (manoeuvre.gait === "run")
      return Math.sqrt(
        RUN_GAITS.run.froude * AutoMovieEngineGravity.STANDARD * l,
      );
    const drill: ITravelSpeedsDrill =
      manoeuvre.gait === "double" ? HUMAN_GAIT_DOUBLE : HUMAN_GAIT_MARCH;
    return (drill.step * drill.cadence) / 60;
  });
}
