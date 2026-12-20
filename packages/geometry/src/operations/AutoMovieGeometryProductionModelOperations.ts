import { modelPartMatrices as internalModelPartMatrices } from "../internal/model-parts/modelPartMatrices";
import { modelGaits as internalModelGaits } from "../internal/model-parts/modelGaits";
import { placementChildNode as internalPlacementChildNode } from "../internal/production-model/placementChildNode";
import { placementNodePrefix as internalPlacementNodePrefix } from "../internal/production-model/placementNodePrefix";
import { productionRuntimeModelId as internalProductionRuntimeModelId } from "../internal/production-model/productionRuntimeModelId";

/** Shared production model operations. */
export namespace AutoMovieGeometryProductionModelOperations {
  /** Synthetic root carrying the rig placement, distinct from all humanoid bone names. */
  export const motionRootNodeId = "root" as const;
  export const placementChildNode = internalPlacementChildNode;
  export const placementNodePrefix = internalPlacementNodePrefix;
  export const productionRuntimeModelId = internalProductionRuntimeModelId;
  export const modelGaits = internalModelGaits;
  export const modelPartMatrices = internalModelPartMatrices;
}
