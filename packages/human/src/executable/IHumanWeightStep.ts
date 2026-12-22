import type { AutoMovieSkinJoint, AutoMovieVector3Tuple } from "@automovie/interface";

/** The steepest edge on which weight passes from one joint to another. */
export interface IHumanWeightStep {
  /** The joint that gains and the joint that loses the most, by name. */
  readonly joints: readonly [AutoMovieSkinJoint, AutoMovieSkinJoint];

  /** Share of the whole weight that changes joints along the edge, 0 to 1. */
  readonly moved: number;

  /** Length of the edge, millimetres. */
  readonly length: number;

  /** Share that changes joints per millimetre. */
  readonly slope: number;

  /** Middle of the edge at rest, metres. */
  readonly position: AutoMovieVector3Tuple;
}
