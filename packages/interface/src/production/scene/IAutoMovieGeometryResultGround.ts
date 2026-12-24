/** The `kind: "ground"` variant of `IAutoMovieGeometryResult`. */
export interface IAutoMovieGeometryResultGround {
  /** Ground sample. */
  kind: "ground";

  /**
   * Height in world meters of the first declared surface at the point; zero
   * when no surface contains it.
   */
  height: number;

  /** Matching surface id, or null. */
  surface: string | null;

  /** Whether the surface is walkable. */
  walkable: boolean;

  /**
   * Every surface at the point in the order of their declaration, as a bridge
   * and the road under it. Empty when the point lies over nothing.
   */
  surfaces: IAutoMovieGeometryResultGround.ISurface[];
}

export namespace IAutoMovieGeometryResultGround {
  /** One surface at the asked point. */
  export interface ISurface {
    /** Surface id. */
    surface: string;

    /** Surface height in world meters. */
    height: number;

    /** Whether the surface is walkable. */
    walkable: boolean;
  }
}
