import type {
  prepareHumanFitTargetsMisses,
} from "../../fit-targets/prepareHumanFitTargetsMisses";

/**
 * A target's misses, whether it is required and bounded, its price against the
 * fit's and its feasibility's tolerance.
 */
export interface IGoal {
  misses: ReturnType<typeof prepareHumanFitTargetsMisses>;
  required: boolean;
  bounded: boolean;
  weight: number;
  tolerance: number;
}
