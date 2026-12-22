import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Consecutive rig points of one body part, in millimetres: left, up, forward. */
export interface IHumanRigLine {
  readonly points: readonly AutoMovieVector3Tuple[];
  /** Direction that a section's front axis follows before transport. */
  readonly front: AutoMovieVector3Tuple;
}
