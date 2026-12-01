import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { prepareLowerHumanPosture } from "../../posture/internal/prepareLowerHumanPosture";
import type { BendLowerStrategy } from "./BendLowerStrategy";
import { bendLowerLower } from "./bendLowerLower";
import { bendLowerHipDrop } from "./bendLowerHipDrop";
import { bendLowerRetreat } from "./bendLowerRetreat";
import { bendLowerStoopReach } from "./bendLowerStoopReach";
import type { IBendLowerStrategyGeometry } from "./IBendLowerStrategyGeometry";

/*
 * Bind a fixed body's strategy at selection. Each descent or return sample
 * still reads its standing pose, actual heel contact and hip FK.
 * Parameter body: The unchanged body supporting the lowering.
 * Parameter strategy: The selected lowering strategy.
 * Returns: A reader taking current standing posture, trunk degrees, movement
 * share, posterior metres and optional FK and lateral degrees.
 */
export function prepareBendLower(
  body: IAutoMovieMotionHumanBody,
  strategy: BendLowerStrategy,
): (
  posture: IAutoMovieMotionHumanPosture,
  pitch: number,
  share: number,
  back: number,
  resolution?: IAutoMoviePoseResolution.ISource,
  lateral?: number,
) => IAutoMovieMotionHumanPosture {
  const geometry: IBendLowerStrategyGeometry = {
    drop: bendLowerHipDrop(body, strategy),
    retreat: bendLowerRetreat(body, strategy),
    deepest: strategy === "stoop" ? bendLowerStoopReach(body) : 0,
  };
  const lowerPlanted: (
    posture: IAutoMovieMotionHumanPosture,
    resolution?: IAutoMoviePoseResolution.ISource,
  ) => IAutoMovieMotionHumanPosture = prepareLowerHumanPosture(body);
  return (posture, pitch, share, back, resolution, lateral = 0) =>
    bendLowerLower(
      body,
      posture,
      strategy,
      pitch,
      share,
      back,
      resolution,
      lateral,
      geometry,
      lowerPlanted,
    );
}
