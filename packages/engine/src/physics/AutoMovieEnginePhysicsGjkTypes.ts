import type { IAutoMovieVector3 } from "@automovie/interface";

/** Type-only contracts for support-mapped convex-solid distance queries. */
export namespace AutoMovieEnginePhysicsGjkTypes {
  /** World support point in the given direction. */
  export type Support = (direction: IAutoMovieVector3) => IAutoMovieVector3;

  /** A convex solid: the convex hull of its core's points widened by a radius. */
  export interface ISolid {
    /** The core's points, world metres; at least one. */
    points: readonly IAutoMovieVector3[];

    /** The radius the core is widened by, metres. */
    radius: number;
  }

  /** Bounds on two solids' signed distance. */
  export interface IBound {
    /**
     * A lower bound, metres; negative infinity where the cores meet, so no
     * bound below is known.
     */
    lower: number;

    /** An upper bound, metres. */
    upper: number;

    /**
     * Where the cores are apart, the direction from the second solid toward the
     * first that the query ended on, any length. Prepare it from one reading of
     * a pair and pass it as the `axis` of later readings of the same pair.
     * Absent where the cores meet.
     */
    axis?: IAutoMovieVector3;
  }
}
