import type { IPlantFittedCandidate } from "./IPlantFittedCandidate";
import type { IPlantSourceCandidate } from "./IPlantSourceCandidate";

/**
 * Best actual source or clamped joint pair, without copying unused intermediate
 * pose arrays.
 */
export type IPlantCandidate = IPlantSourceCandidate | IPlantFittedCandidate;
