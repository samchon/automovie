import type { IEstimatesRod } from "./IEstimatesRod";
import type { IEstimatesBolt } from "./IEstimatesBolt";
import type { IEstimatesLever } from "./IEstimatesLever";

/** The `ESTIMATES`. */
export interface IEstimates {
  rod: Readonly<IEstimatesRod>;
  bolt: Readonly<IEstimatesBolt>;
  lever: Readonly<IEstimatesLever>;
}
