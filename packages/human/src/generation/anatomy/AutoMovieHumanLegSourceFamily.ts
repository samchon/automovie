import type { IAutoMovieHumanLegSourceFamily } from "@automovie/interface";

import { humanLegSourceFamilyCreate } from "../../internal/leg/leg-source-family/humanLegSourceFamilyCreate";

/**
 * One leg family authors its local calf/ankle law before the full proximal
 * source is requested.
 */
export namespace AutoMovieHumanLegSourceFamily {
  /**
   * Own the lazy base and explicit completion without a global registry.
   */
  export function create(
    input: IAutoMovieHumanLegSourceFamily.IInput,
  ): IAutoMovieHumanLegSourceFamily.IOutput {
    return humanLegSourceFamilyCreate(input);
  }
}
