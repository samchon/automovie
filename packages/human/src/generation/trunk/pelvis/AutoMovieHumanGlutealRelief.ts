import type {
  IAutoMovieHumanGlutealRelief,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import { humanGlutealReliefCreate } from "../../../internal/trunk/gluteal-relief/humanGlutealReliefCreate";

/**
 * The buttocks merged into the trunk: the left gluteal mass sampled as a
 * relief window over the trunk's chart on the posterior sectors, moving the
 * base along the gluteal axis, and the right window its reflection (rule J6).
 * The window starts at the crotch ring and vanishes there with its slope and
 * curvature (J7), so the ring the legs share is untouched.
 */
export namespace AutoMovieHumanGlutealRelief {
  /**
   * Both buttocks' windows.
   *
   * @param input The dome, the base and the phase map.
   * @returns The left and the right window; none when the dome has no height.
   */
  export function create(
    input: IAutoMovieHumanGlutealRelief.IInput,
  ): IAutoMovieLoftRelief[] {
    return humanGlutealReliefCreate(input);
  }
}
