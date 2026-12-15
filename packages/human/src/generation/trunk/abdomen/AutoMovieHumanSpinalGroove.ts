import type {
  IAutoMovieHumanTrunkFeature,
  IAutoMovieHumanTrunkFeatureFrame,
  IAutoMovieHumanTrunkReliefNet,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import { humanSpinalGrooveCreate } from "../../../internal/trunk/spinal-groove/humanSpinalGrooveCreate";
import { humanSpinalGrooveFeature } from "../../../internal/trunk/spinal-groove/humanSpinalGrooveFeature";

/**
 * The spinal furrow merged into the trunk: a groove window centred on the
 * back midline from just above the buttock point to the trunk's top layer,
 * moving the skin forward (a negative height along the backward axis). Its own
 * mirror. A taut tape bridges the furrow, so no tape reads it.
 */
export namespace AutoMovieHumanSpinalGroove {
  /**
   * The furrow as a feature.
   *
   * @param frame The spinal frame, centred at the furrow's middle.
   * @param half Half length of the furrow along it, mm.
   * @returns The furrow as a height field.
   */
  export function feature(
    frame: IAutoMovieHumanTrunkFeatureFrame.IFrame,
    half: number,
  ): IAutoMovieHumanTrunkFeature {
    return humanSpinalGrooveFeature(frame, half);
  }

  /**
   * The window.
   *
   * @param frame The spinal frame.
   * @param half Half length of the furrow, mm.
   * @param base The trunk's base surface.
   * @param halfPhase The phase half width that spans the furrow's radius on the back, radians.
   * @returns The relief.
   */
  export function create(
    frame: IAutoMovieHumanTrunkFeatureFrame.IFrame,
    half: number,
    base: IAutoMovieHumanTrunkReliefNet.IBase,
    halfPhase: number,
  ): IAutoMovieLoftRelief {
    return humanSpinalGrooveCreate(frame, half, base, halfPhase);
  }
}
