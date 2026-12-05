import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanPosture, IAutoMovieVector3 } from "@automovie/interface";
import { prepareStuntFallLiveBlend } from "./prepareStuntFallLiveBlend";

/**
 * Blend two fixed shapes placed on the same moving hips point. Each offset
 * is measured from its shape's root to the hips.
 */
export function prepareStuntFallBlendAt(
  from: IAutoMovieMotionHumanPosture,
  to: IAutoMovieMotionHumanPosture,
  fromOffset: IAutoMovieVector3,
  toOffset: IAutoMovieVector3,
): (hips: IAutoMovieVector3, weight: number) => IAutoMovieMotionHumanPosture {
  // Place both roots before blending to preserve world-space rounding.
  const blend: ReturnType<typeof prepareStuntFallLiveBlend<IAutoMovieVector3>> =
    prepareStuntFallLiveBlend<IAutoMovieVector3>(from, to, {
      fromRoot: (hips): IAutoMovieVector3 =>
        AutoMovieEngineVector3.subtract(hips, fromOffset),
      toRoot: (hips): IAutoMovieVector3 =>
        AutoMovieEngineVector3.subtract(hips, toOffset),
    });
  return (
    hips: IAutoMovieVector3,
    weight: number,
  ): IAutoMovieMotionHumanPosture => blend(weight, hips);
}
