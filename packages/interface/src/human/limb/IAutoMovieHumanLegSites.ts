import type { AutoMovieHumanSexPair } from "../parameters/AutoMovieHumanSexPair";
import type { IAutoMovieHumanAffineFit } from "../anatomy/IAutoMovieHumanAffineFit";

/** Thigh-site regressions that place the leg's sections. */
export namespace IAutoMovieHumanLegSites {
  /**
   * Thigh clearance on the proximal thigh girth, women and men, mm: R2 0.66 and
   * 0.74, residual SD 7.0 and 6.4 mm.
   */
  export type ThighDepthOnThigh =
    AutoMovieHumanSexPair<IAutoMovieHumanAffineFit>;
}
