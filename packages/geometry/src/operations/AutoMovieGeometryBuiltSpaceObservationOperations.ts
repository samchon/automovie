import { builtSpaceStatesVolume as internalBuiltSpaceStatesVolume } from "../internal/built-space-volume/builtSpaceStatesVolume";
import { prepareBuiltSpaceContainment as internalPrepareBuiltSpaceContainment } from "../internal/built-space-volume/prepareBuiltSpaceContainment";
import { prepareSpaceSubtreeContainment as internalPrepareSpaceSubtreeContainment } from "../internal/built-space-volume/prepareSpaceSubtreeContainment";
import { prepareSpaceObservationStations as internalPrepareSpaceObservationStations } from "../internal/built-space-observation/prepareSpaceObservationStations";
import { requireBuiltSpace as internalRequireBuiltSpace } from "../internal/built-space-volume/requireBuiltSpace";
import { OBSERVATION_EPSILON as internalOBSERVATION_EPSILON } from "../internal/built-space-observation/OBSERVATION_EPSILON";

/** Shared built space observation operations. */
export namespace AutoMovieGeometryBuiltSpaceObservationOperations {
  export const OBSERVATION_EPSILON = internalOBSERVATION_EPSILON;
  export const requireBuiltSpace = internalRequireBuiltSpace;
  export const prepareSpaceObservationStations = internalPrepareSpaceObservationStations;
  export const prepareBuiltSpaceContainment = internalPrepareBuiltSpaceContainment;
  export const prepareSpaceSubtreeContainment = internalPrepareSpaceSubtreeContainment;
  export const builtSpaceStatesVolume = internalBuiltSpaceStatesVolume;
}
