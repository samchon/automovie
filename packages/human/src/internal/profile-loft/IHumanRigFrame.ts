import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Plane across a rig line. Side is the cross product of along and front. */
export interface IHumanRigFrame {
  readonly origin: AutoMovieVector3Tuple;
  readonly side: AutoMovieVector3Tuple;
  readonly front: AutoMovieVector3Tuple;
  readonly along: AutoMovieVector3Tuple;
}
