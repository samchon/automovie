/** The `kind: "ground"` variant of `IAutoMovieGeometryResult`. */
export interface IAutoMovieGeometryResultGround {
  /** Ground sample. */
  kind: "ground";

  /** Surface height in world meters; zero when no surface contains the point. */
  height: number;

  /** Matching surface id, or null. */
  surface: string | null;

  /** Whether the surface is walkable. */
  walkable: boolean;
}
