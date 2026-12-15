import type {
  IAutoMovieHumanEyeSeat,
  IAutoMovieHumanHeadEyeOpening,
  IAutoMovieHumanHeadLayout,
  IAutoMovieHumanHeadPrior,
  IAutoMovieHumanLoftAperture,
} from "@automovie/interface";

import { humanHeadEyeMargin } from "../../../internal/head/head-eye-margin/humanHeadEyeMargin";

/**
 * One lid margin as a short Fourier series about its globe, the right one the
 * reflection of the left (every sine harmonic changes sign), its canthi the
 * fissure length apart in 3D.
 */
export namespace AutoMovieHumanHeadEyeMargin {
  /** One lid margin, a short Fourier series about its globe. */
  export function margin(
    plan: IAutoMovieHumanHeadLayout,
    face: IAutoMovieHumanHeadPrior.IFace,
    eye: IAutoMovieHumanEyeSeat,
    o: IAutoMovieHumanHeadEyeOpening,
    sign: 1 | -1,
  ): IAutoMovieHumanLoftAperture {
    return humanHeadEyeMargin(plan, face, eye, o, sign);
  }
}
