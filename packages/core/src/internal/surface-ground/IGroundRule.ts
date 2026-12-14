import type { IAutoMovieWorldGroundSample } from "@automovie/interface";

/** The prepared readers of one height rule. */
export interface IGroundRule {
  /** Read the height at a horizontal point, in metres. */
  height: (x: number, z: number) => number;

  /** Read the height and upward normal at a horizontal point. */
  sample: (x: number, z: number) => IAutoMovieWorldGroundSample;
}
