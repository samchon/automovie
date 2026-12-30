import type { IAutoMovieWorldGroundSample } from "@automovie/interface";

/** The prepared readers of one height rule. */
export interface IGroundRule {
  /** Read the height at a horizontal point, in metres. */
  height: (x: number, z: number) => number;

  /** Retain the sampled cell or grade only when support selection also needs a normal. */
  probe?: (x: number, z: number) => {
    readonly height: number;
    readonly normal: () => IAutoMovieWorldGroundSample["normal"];
  };

  /** Reuse the height when the same rule already selected this point. */
  sample: (x: number, z: number, selected?: number) => IAutoMovieWorldGroundSample;
}
