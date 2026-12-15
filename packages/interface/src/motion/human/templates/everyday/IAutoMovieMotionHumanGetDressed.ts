import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";

/**
 * Authoring inputs and presets for dressing another performer.
 */
export namespace IAutoMovieMotionHumanGetDressed {
  /** The parameters of straightening a partner's tie. */
  export interface IStraightenPartnerTie {
    /** The partner's subject whose tie is straightened. */
    partner: string;

    /** The smoothing hand. */
    side: AutoMovieHumanSide;
  }

  /** The parameters of adjusting a cuff. */
  export interface IAdjustCuff {
    /** The side of the sleeve being adjusted. */
    cuff: AutoMovieHumanSide;
  }
}
