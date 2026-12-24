import { prepareSpaceObservationStations as internalPrepareSpaceObservationStations } from "../internal/built-space-observation/prepareSpaceObservationStations";
import { builtSpaceStatesVolume as internalBuiltSpaceStatesVolume } from "../internal/built-space-volume/builtSpaceStatesVolume";
import { prepareBuiltSpaceContainment as internalPrepareBuiltSpaceContainment } from "../internal/built-space-volume/prepareBuiltSpaceContainment";
import { prepareSpaceSubtreeContainment as internalPrepareSpaceSubtreeContainment } from "../internal/built-space-volume/prepareSpaceSubtreeContainment";
import { requireBuiltSpace as internalRequireBuiltSpace } from "../internal/built-space-volume/requireBuiltSpace";

/** Shared built space observation operations. */
export namespace AutoMovieGeometryBuiltSpaceObservationOperations {
  export const requireBuiltSpace = internalRequireBuiltSpace;
  export const prepareSpaceObservationStations = internalPrepareSpaceObservationStations;
  export const prepareBuiltSpaceContainment = internalPrepareBuiltSpaceContainment;
  export const prepareSpaceSubtreeContainment = internalPrepareSpaceSubtreeContainment;
  export const builtSpaceStatesVolume = internalBuiltSpaceStatesVolume;
}
