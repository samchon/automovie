import type {
  AutoMovieCompilerSide,
  IAutoMoviePerformanceReader,
  IAutoMovieStagedSample,
} from "@automovie/interface";

import type { IStagedFeature } from "../staged/IStagedFeature";

/** What a camera placement reads at one instant: the clock and what it frames. */
export type ICameraSample = ICameraSample.IClock & (
  | Pick<IAutoMoviePerformanceReader.ISample, "performers">
  | ICameraSample.IStaged
);

export namespace ICameraSample {
  /** The instant. */
  export interface IClock {
    readonly filmSecond: number;
    /** From which side a jump at this instant is read. Absent, from the right. */
    readonly side?: AutoMovieCompilerSide;
  }

  /** The bodies of a staged scene. */
  export interface IStaged {
    readonly staged: Pick<IAutoMovieStagedSample, "bodies">;
    /** The link and the place in it of each feature that the shot names. */
    readonly features: ReadonlyMap<object, IStagedFeature>;
  }
}
