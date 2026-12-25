import type { IAutoMoviePlantingCluster } from "./IAutoMoviePlantingCluster";
import type { IAutoMoviePlantingDomain } from "./IAutoMoviePlantingDomain";

/**
 * Recipe and optional multiplicity for counting the complete untrimmed plant
 * without emitting geometry. plantingBudget walks the growth round by round with the
 * largest limb of each kind, and floors each organ's density times that limb's
 * length for the levels that bear it. Age and trimming do not reduce this upper
 * report; declared caps are reported separately rather than clipping it.
 *
 * Callers must bound the growth's rounds before this linear walk. This helper
 * performs no validation, no pairing check and no allocation proportional to
 * the reported population; unchecked products may overflow. Inputs are borrowed
 * unchanged and the fresh scalar result is caller-owned. validatePlantingDomain
 * uses the counts for admission and measureInventorySimulation
 * uses them for cost.
 */
export interface IAutoMoviePlantingBudgetInput {
  /**
   * Recipe supplying the growth, organs and declared branch/organ caps; no admission
   * runs inside plantingBudget.
   */
  domain: IAutoMoviePlantingDomain;

  /**
   * Only count is read, multiplying both population estimates; omission means
   * one member. Count is requested, not the number accepted by arrangement.
   */
  cluster?: IAutoMoviePlantingCluster | undefined;
}
