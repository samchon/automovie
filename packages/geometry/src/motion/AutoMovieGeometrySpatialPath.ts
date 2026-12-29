import { arcParameters as parameters } from "../internal/spatial-path/arcParameters";
import { prepareSpatialPath } from "../internal/spatial-path/prepareSpatialPath";

/** Spatial course shared by rail motion and camera travel. */
export namespace AutoMovieGeometrySpatialPath {
  /** Prepare distance and frame tables, or return null for a degenerate course. */
  export function prepare(
    ...args: Parameters<typeof prepareSpatialPath>
  ): ReturnType<typeof prepareSpatialPath> {
    return prepareSpatialPath(...args);
  }

  /** Unit-interval chord lookup for one cubic Hermite span, including both ends. */
  export function arcParameters(
    ...args: Parameters<typeof parameters>
  ): ReturnType<typeof parameters> {
    return parameters(...args);
  }
}
