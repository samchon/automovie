/**
 * Compact result of measuring the current compiled geometry through a
 * production query.
 */
export type IAutoMovieGeometryResult =
  | IAutoMovieGeometryResult.IDistance
  | IAutoMovieGeometryResult.IGround
  | IAutoMovieGeometryResult.IMeasurement;

/** Named shapes of `IAutoMovieGeometryResult`. */
export namespace IAutoMovieGeometryResult {
  /** The `kind: "distance"` variant of `IAutoMovieGeometryResult`. */
  export interface IDistance {
    /** Distance in meters. */
    kind: "distance";

    /** Measured value. */
    meters: number;
  }

  /** The `kind: "ground"` variant of `IAutoMovieGeometryResult`. */
  export interface IGround {
    /** Ground sample. */
    kind: "ground";

    /** Surface height in world meters; zero when no surface contains the point. */
    height: number;

    /** Matching surface id, or null. */
    surface: string | null;

    /** Whether the surface is walkable. */
    walkable: boolean;
  }

  /** The `kind: "measurement"` variant of `IAutoMovieGeometryResult`. */
  export interface IMeasurement {
    /** Generic current-compile measurement. */
    kind: "measurement";

    /**
     * Query-specific named metrics; each metric's units and meaning belong to
     * that query.
     */
    values: Record<string, number | string | boolean>;
  }
}
