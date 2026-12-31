import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IBoneHeat } from "./IBoneHeat";

/** A surface and the bones that give heat to it. */
export interface IBoneHeatInput {
  /** The points of the surface. */
  readonly vertices: readonly IAutoMovieVector3[];

  /** Its triangles, three places in `vertices` each. */
  readonly triangles: ArrayLike<number>;

  /** The straight pieces of each bone, by their two ends. A bone without any gives nothing. */
  readonly bones: readonly (readonly (readonly [
    IAutoMovieVector3,
    IAutoMovieVector3,
  ])[])[];

  /** Distance below which two lengths are equal, metres. */
  readonly tolerance: number;

  /** Whether the straight way from a vertex to a point runs inside the body. */
  readonly sees: (
    vertex: number,
    point: IAutoMovieVector3,
    bone: number,
    bar: number,
    share: number,
  ) => boolean;

  /** Shares of the bones at the vertices where they are known, each adding up to one. */
  readonly held?: ReadonlyMap<number, ReadonlyMap<number, number>>;

  /**
   * Additional fixed shares that depend on the first solution. Existing holds
   * take precedence. Both solutions use the same surface and visibility.
   */
  readonly holdMore?: (
    open: IBoneHeat,
  ) => ReadonlyMap<number, ReadonlyMap<number, number>>;

  /**
   * The joints, each with the way from the axis of the segment that turns there to its skin,
   * metres. Without them the heat spreads as wide as the bones lie deep.
   *
   * At the distance `r` from a joint the heat spreads no wider than `radius + growth * r`.
   */
  readonly joints?: readonly {
    readonly at: IAutoMovieVector3;

    /** @exclusiveMinimum 0 */
    readonly radius: number;

    /**
     * How much wider the heat may spread for each metre from the joint. Without it the
     * joint limits the whole surface to its radius.
     *
     * @minimum 0
     */
    readonly growth?: number;
  }[];
}
