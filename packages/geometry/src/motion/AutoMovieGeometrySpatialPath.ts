import { arcParameters as parameters } from "../internal/spatial-path/arcParameters";
import { prepareSpatialPath } from "../internal/spatial-path/prepareSpatialPath";

/** Spatial course shared by rail motion and camera travel. */
export namespace AutoMovieGeometrySpatialPath {
  /** Prepare distance and frame tables, or return null for a degenerate course. */
  export const prepare: typeof prepareSpatialPath = prepareSpatialPath;
  /** Unit-interval chord lookup for one cubic Hermite span, including both ends. */
  export const arcParameters: typeof parameters = parameters;
}
