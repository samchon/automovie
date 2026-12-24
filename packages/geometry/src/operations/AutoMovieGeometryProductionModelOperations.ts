import { measureModelContacts as internalMeasureModelContacts } from "../internal/model-contacts/measureModelContacts";
import { measureModelCrossings as internalMeasureModelCrossings } from "../internal/model-contacts/measureModelCrossings";
import { separateMeshSequence as internalSeparateMeshSequence } from "../internal/model-contacts/separateMeshSequence";
import { modelGaits as internalModelGaits } from "../internal/model-parts/modelGaits";
import { modelPartMatrices as internalModelPartMatrices } from "../internal/model-parts/modelPartMatrices";
import { modelPartPoints as internalModelPartPoints } from "../internal/model-parts/modelPartPoints";
import { placementChildNode as internalPlacementChildNode } from "../internal/production-model/placementChildNode";
import { placementNodePrefix as internalPlacementNodePrefix } from "../internal/production-model/placementNodePrefix";
import { productionRuntimeModelId as internalProductionRuntimeModelId } from "../internal/production-model/productionRuntimeModelId";

/** Shared production model operations. */
export namespace AutoMovieGeometryProductionModelOperations {
  export const modelPartPoints = internalModelPartPoints;
  export const measureModelContacts = internalMeasureModelContacts;
  export const measureModelCrossings = internalMeasureModelCrossings;
  export const separateMeshSequence = internalSeparateMeshSequence;
  /** Synthetic root carrying the rig placement, distinct from all humanoid bone names. */
  export const motionRootNodeId = "root" as const;
  export const placementChildNode = internalPlacementChildNode;
  export const placementNodePrefix = internalPlacementNodePrefix;
  export const productionRuntimeModelId = internalProductionRuntimeModelId;
  export const modelGaits = internalModelGaits;
  export const modelPartMatrices = internalModelPartMatrices;
}
