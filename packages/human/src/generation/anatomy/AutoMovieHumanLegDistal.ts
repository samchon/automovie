import type {
  IAutoMovieHumanFootSource,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanLegDistalRetain } from "../../internal/leg/leg-distal/humanLegDistalRetain";

/** Retain distal Human source authority. */
export namespace AutoMovieHumanLegDistal {
  /**
   * Retain the unchanged named-thigh-and-later generating authority.
   */
  export function retain(
    part: IAutoMovieViewPart,
    thigh: number,
  ): IAutoMovieHumanFootSource.IRegion {
    return humanLegDistalRetain(part, thigh);
  }
}
