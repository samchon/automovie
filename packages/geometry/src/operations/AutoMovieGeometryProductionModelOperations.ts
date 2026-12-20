import { modelPartMatrices as internalModelPartMatrices } from "../internal/model-parts/modelPartMatrices";
import { modelGaits as internalModelGaits } from "../internal/model-parts/modelGaits";
import { productionRuntimeModelId as internalProductionRuntimeModelId } from "../internal/production-model/productionRuntimeModelId";

/** Shared production model operations. */
export namespace AutoMovieGeometryProductionModelOperations {
  export const productionRuntimeModelId = internalProductionRuntimeModelId;
  export const modelGaits = internalModelGaits;
  export const modelPartMatrices = internalModelPartMatrices;
}
