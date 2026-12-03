import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Support and signed-distance contracts for the convex GJK queries. */
export namespace AutoMovieEnginePhysicsGjkTypes {
  /** World support point in the given direction. */
  export type Support = (direction: IAutoMovieVector3) => IAutoMovieVector3;

  /** Convex hull of the supplied points widened by a closed ball. */
  export interface ISolid {
    /** Ordered, nonempty core vertices in one query frame, metres. */
    points: readonly IAutoMovieVector3[];

    /** Finite nonnegative widening radius, metres. */
    radius: number;
  }

  /** Enclosure of the signed distance, positive outside and negative inside. */
  export interface IBound {
    /** Proved lower endpoint, metres, or negative infinity. */
    readonly lower: number;

    /** Proved upper endpoint, metres, or positive infinity. */
    readonly upper: number;

    /**
     * Direction of the support plane that proved the positive lower endpoint.
     * It has arbitrary positive scale and belongs to this result. Reuse it
     * explicitly for the same ordered pair in the same frame.
     */
    readonly axis?: IAutoMovieVector3;
  }

  /** Read a prepared shape pair at two parent poses in the same query frame. */
  export type PlacedPairBounds = (
    a: IAutoMovieRigidTransform,
    b: IAutoMovieRigidTransform,
    axis?: IAutoMovieVector3,
  ) => IBound;
}
