import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** One tread of a flight, in the order it is climbed. */
export interface IGaitTread {
  /** The middle of its walking surface, +Y up and +Z along the climb. */
  place: IAutoMovieRigidTransform;

  /** Metres from its near edge to its far edge along the climb. */
  depth: number;
}
