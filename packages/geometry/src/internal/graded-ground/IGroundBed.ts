import type { IAutoMovieHeightRule } from "@automovie/interface";

import type { IBedEdge } from "./IBedEdge";
import type { IBedVerge } from "./IBedVerge";
import type { IGroundSlope } from "./IGroundSlope";

/** One bed prepared for any point. */
export interface IGroundBed {
  /** Its corners, counterclockwise as points of `x` and `z`. */
  readonly polygon: readonly IAutoMovieHeightRule.IBedCorner[];

  /** Its sides, each from the corner of its index. */
  readonly edges: readonly IBedEdge[];

  /** Width around it that keeps its height, metres. */
  readonly margin: number;

  /** The height of its own plane at a point and its climb. */
  readonly plane: (x: number, z: number) => IGroundSlope;

  /** Distance from its polygon over the plan, metres; 0 on it. */
  readonly distance: (x: number, z: number) => number;

  /** A circle about its polygon, and the heights that the bed takes. */
  readonly reach: {
    readonly x: number;
    readonly z: number;
    readonly radius: number;
    readonly lowest: number;
    readonly highest: number;
  };

  /** Where the relief is higher. */
  readonly cut: IBedVerge;

  /** Where the relief is lower. */
  readonly fill: IBedVerge;

  /**
   * Read membership, cut and fill in one shared oriented edge pass.
   */
  readonly sample?: (
    x: number,
    z: number,
    outer: boolean,
  ) => {
    readonly inside: boolean;
    readonly cut: IGroundSlope;
    readonly fill: IGroundSlope;
  };
}
