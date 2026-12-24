import type { AutoMovieCompilerSide, IAutoMovieStagedSample } from "@automovie/interface";

import type { IStagedFeature } from "../staged/IStagedFeature";

/** What a camera placement reads at one instant: the clock and what it frames. */
export interface ICameraSample {
  readonly filmSecond: number;
  /** From which side a jump at this instant is read. Absent, from the right. */
  readonly side?: AutoMovieCompilerSide;
  /** The bodies of the scene, none for a camera that follows none of them. */
  readonly staged: Pick<IAutoMovieStagedSample, "bodies">;
  /** The link and the place in it of each feature that the shot names. */
  readonly features: ReadonlyMap<object, IStagedFeature>;
}
