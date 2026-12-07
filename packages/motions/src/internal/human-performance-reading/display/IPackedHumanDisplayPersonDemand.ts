import type { AutoMovieHumanoidBone } from "@automovie/interface";

/** One performer's bone order in a packed display request. */
export interface IPackedHumanDisplayPersonDemand {
  /** Performer subject id. */
  readonly subject: string;

  /** Emitted bone names in row order `0..P-1`. */
  readonly order: readonly AutoMovieHumanoidBone[];
}
