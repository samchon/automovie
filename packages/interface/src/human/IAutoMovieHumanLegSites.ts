import type { AutoMovieHumanSexPair } from "./AutoMovieHumanSexPair";
import type { IAutoMovieHumanAffineFit } from "./IAutoMovieHumanAffineFit";

/** Thigh-site regressions that place the leg's sections. */
export namespace IAutoMovieHumanLegSites {
  /**
   * Thigh clearance on the proximal thigh girth, women and men, mm: R2 0.66 and
   * 0.74, residual SD 7.0 and 6.4 mm.
   */
  export type ThighDepthOnThigh =
    AutoMovieHumanSexPair<IAutoMovieHumanAffineFit>;
}
