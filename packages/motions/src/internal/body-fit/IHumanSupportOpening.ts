import type { IHumanBodyFitMeritEvaluation } from "./IHumanBodyFitMeritEvaluation";
import type { IHumanBodyFitMeritMerit } from "./IHumanBodyFitMeritMerit";

/** One support key's original merit and the exact preferred reading it judged. */
export interface IHumanSupportOpening {
  key: Float64Array;
  merit: IHumanBodyFitMeritMerit;
  stated: IHumanBodyFitMeritEvaluation;
}
