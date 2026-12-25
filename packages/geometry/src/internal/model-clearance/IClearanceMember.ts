import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IClearanceSolid } from "./IClearanceSolid";

/** One part of a group that moves as a whole to where it keeps a gap. */
export interface IClearanceMember {
  readonly id: string;
  /** Where its frame lies, metres. */
  readonly origin: IAutoMovieVector3;
  readonly solids: readonly IClearanceSolid[];
}
