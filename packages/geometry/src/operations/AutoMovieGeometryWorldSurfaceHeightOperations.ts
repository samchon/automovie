import { boundWorldPoints as internalBoundWorldPoints } from "../internal/world-point-bounds/boundWorldPoints";
import { prepareReadGroundHeight as internalPrepareReadGroundHeight } from "../internal/world-surface-height/prepareReadGroundHeight";

/** Shared world surface height operations. */
export namespace AutoMovieGeometryWorldSurfaceHeightOperations {
  export const prepareReadGroundHeight = internalPrepareReadGroundHeight;
  export const boundWorldPoints = internalBoundWorldPoints;
}
