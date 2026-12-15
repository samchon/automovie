import { HUMAN_SKIN_STEP_GLIDE } from "../../internal/anatomical-support/skin-step/HUMAN_SKIN_STEP_GLIDE";
import { HUMAN_SKIN_STEP_LEVEL } from "../../internal/anatomical-support/skin-step/HUMAN_SKIN_STEP_LEVEL";
import { HUMAN_SKIN_STEP_SLOPE } from "../../internal/anatomical-support/skin-step/HUMAN_SKIN_STEP_SLOPE";
import { humanSkinStepGlide } from "../../internal/anatomical-support/skin-step/humanSkinStepGlide";
import { humanSkinStepPrepareRamp } from "../../internal/anatomical-support/skin-step/humanSkinStepPrepareRamp";
import { humanSkinStepSlide } from "../../internal/anatomical-support/skin-step/humanSkinStepSlide";

/**
 * The steps a skin share climbs on from one bone to the next.
 *
 * A share's stretch follows its steepest slope, so a limb's transition climbs
 * on `slide`, whose slope is level over its middle and eases in and out on
 * cubic shoulders: flat to the second derivative at both ends, with a peak
 * slope of `1 / (1 - GLIDE)` of the mean against 15/8 for the quintic step. The
 * jaw and the head keep the quintic `ramp` their cuts were sized on.
 */
export namespace AutoMovieHumanSkinStep {
  /**
   * Share of each half of the `glide` step spent easing in or out. A quarter
   * keeps the peak slope at 4/3 of the mean while the share's curvature at the
   * ends stays within twice the quintic's (convention).
   */
  export const GLIDE = HUMAN_SKIN_STEP_GLIDE;

  /**
   * Peak slope of the `slide` step per half width, `1 / (2 (1 - GLIDE))`
   * (derived from `glide`).
   */
  export const SLOPE = HUMAN_SKIN_STEP_SLOPE;

  /**
   * Share of a ramp's half width over which the slope is level, `1 - 2 GLIDE`
   * (derived from `glide`).
   */
  export const LEVEL = HUMAN_SKIN_STEP_LEVEL;

  /**
   * A quintic step from 0 at -1 to 1 at 1, flat to the second derivative at
   * both.
   */
  export function prepareRamp(): (x: number) => number {
    return humanSkinStepPrepareRamp();
  }

  /** A limb's step from 0 at -1 to 1 at 1, see {@link glide}. */
  export function slide(x: number): number {
    return humanSkinStepSlide(x);
  }

  /** A step from 0 at 0 to 1 at 1 with a level middle and cubic shoulders. */
  export function glide(x: number): number {
    return humanSkinStepGlide(x);
  }
}
