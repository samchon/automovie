import type { IAutoMovieHumanHeadNeckLayout } from "./IAutoMovieHumanHeadNeckLayout";

/** The placed head and neck of one person. */
export namespace IAutoMovieHumanHeadPlacement {
  /** The neck declaration with the tragion that places the ears. */
  export interface IOutput {
    /** The neck with its selected placement, in calibration mm. */
    readonly neck: IAutoMovieHumanHeadNeckLayout.IOutput;

    /** Height of the tragion, calibration mm. */
    readonly tragion: number;
  }
}
