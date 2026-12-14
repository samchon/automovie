import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { IReacher } from "./IReacher";

/** One admitted reach chain's held start, reacher and arrival tolerance. */
export interface IReachBinding {
  /** Hold the base articulations within their links' limits. */
  held: (base: readonly IAutoMovieQuaternion[]) => IAutoMovieQuaternion[];

  /** The chain's links, segments and frame readers. */
  reacher: IReacher;

  /** Metres within which a kept attitude counts as arrived. */
  tolerance: number;
}
