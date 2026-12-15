import type {
  IAutoMovieHumanHeadInputs,
  IAutoMovieHumanHeadLayout,
  IAutoMovieHumanNeckSource,
} from "@automovie/interface";

import { humanHeadLayoutCreate } from "../../../internal/head/head-layout/humanHeadLayoutCreate";
import { humanHeadLayoutSeat } from "../../../internal/head/head-layout/humanHeadLayoutSeat";

/**
 * The head lane's anatomical layout from a pure neck generating record.
 * Harmonic means, the adopted posterior C7 point and the endpoint dx/dy
 * are already explicit in that record; this consumer constructs neither
 * a neck chain nor the retired head surface, jaw or ear assembly.
 */
export namespace AutoMovieHumanHeadLayout {
  /**
   * Place the head without constructing a second skin.
   *
   * @param source The same pure generating record shared by the body, with an analytic mean, posterior point and endpoint secant, calibration mm.
   * @param inputs Head dimensions and stature in world mm.
   * @returns The lane's layout in calibration mm.
   */
  export function create(
    source: IAutoMovieHumanNeckSource.IOutput,
    inputs: IAutoMovieHumanHeadInputs,
  ): IAutoMovieHumanHeadLayout {
    return humanHeadLayoutCreate(source, inputs);
  }

  /**
   * World height of the adopted posterior C7 point, mm. NeckConstruction
   * closes its generating ring's mean from this named-point constraint.
   */
  export function seat(inputs: IAutoMovieHumanHeadInputs): number {
    return humanHeadLayoutSeat(inputs);
  }
}
