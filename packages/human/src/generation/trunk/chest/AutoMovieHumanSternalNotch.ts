import type {
  IAutoMovieHumanSternalNotch,
  IAutoMovieHumanTrunkFeature,
  IAutoMovieHumanTrunkFeatureFrame,
  IAutoMovieHumanTrunkReliefNet,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import { HUMAN_STERNAL_NOTCH_CLEARANCE } from "../../../internal/chest/sternal-notch/HUMAN_STERNAL_NOTCH_CLEARANCE";
import { humanSternalNotchCreate } from "../../../internal/chest/sternal-notch/humanSternalNotchCreate";
import { humanSternalNotchFeature } from "../../../internal/chest/sternal-notch/humanSternalNotchFeature";
import { humanSternalNotchFrame } from "../../../internal/chest/sternal-notch/humanSternalNotchFrame";

/**
 * The sternal notch carved into the shoulders: the hollow as a relief window
 * centred on the front midline under the neck's bottom ring, moving the skin
 * back along the frame's axis, so its depth is at most zero everywhere (the
 * carve's sign, `AutoMovieHumanSeamCarve.dent`). Its own mirror: the window
 * is symmetric about the midline, so the two sides agree. The edge vanishes
 * with slope and curvature (J7) a clearance under the shoulders' top layer,
 * the neck's copied ring, so the seam with the neck keeps the neck's jets.
 */
export namespace AutoMovieHumanSternalNotch {
  /** Gap between the window's top and the neck's bottom ring, mm: the window ends inside the shoulders' chain. */
  export const CLEARANCE = HUMAN_STERNAL_NOTCH_CLEARANCE;

  /**
   * The notch's frame under a neck ring.
   *
   * @param neck Height of the neck's bottom ring, mm.
   * @param front The front midline's forward place at the notch, as a function of height, mm.
   * @returns The frame.
   */
  export function frame(
    neck: number,
    front: IAutoMovieHumanSternalNotch.FrameFront,
  ): IAutoMovieHumanTrunkFeatureFrame.IFrame {
    return humanSternalNotchFrame(neck, front);
  }

  /**
   * The hollow as a feature.
   *
   * @param at The notch's frame.
   * @returns The hollow as a height field.
   */
  export function feature(
    at: IAutoMovieHumanTrunkFeatureFrame.IFrame,
  ): IAutoMovieHumanTrunkFeature {
    return humanSternalNotchFeature(at);
  }

  /**
   * The window.
   *
   * @param at The notch's frame.
   * @param base The trunk's base surface.
   * @param halfPhase The phase half width that spans the notch's half width on the front, radians.
   * @returns The relief.
   */
  export function create(
    at: IAutoMovieHumanTrunkFeatureFrame.IFrame,
    base: IAutoMovieHumanTrunkReliefNet.IBase,
    halfPhase: number,
  ): IAutoMovieLoftRelief {
    return humanSternalNotchCreate(at, base, halfPhase);
  }
}
