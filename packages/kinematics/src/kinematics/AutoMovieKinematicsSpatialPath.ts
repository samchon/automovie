import { prepareSpatialPath } from "../internal/spatial-path/prepareSpatialPath";

/** Spatial course shared by rail motion and camera travel. */
export namespace AutoMovieKinematicsSpatialPath {
  /** Prepare distance and frame tables, or return null for a degenerate course. */
  export const prepare: typeof prepareSpatialPath = prepareSpatialPath;
}
