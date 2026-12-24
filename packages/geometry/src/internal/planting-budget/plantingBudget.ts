import type {
  IAutoMoviePlantingBudget,
  IAutoMoviePlantingBudgetInput,
} from "@automovie/interface";

import { growthRounds } from "../model-vegetation/growthRounds";
import { organsOf } from "../planting-growth/organsOf";

/**
 * Measure a recipe's branch and organ upper counts, fully grown and untrimmed, and
 * optional member products without deriving geometry.
 */
export function plantingBudget(
  props: IAutoMoviePlantingBudgetInput,
): IAutoMoviePlantingBudget {
  const { domain }: typeof props = props;
  let worstCaseBranches: number = 0;
  let worstCaseOrgans: number = 0;
  for (const { depth, count, length, sections } of growthRounds(domain.growth)) {
    worstCaseBranches += count * sections;
    for (const organ of domain.organs) {
      const each: number = organsOf(organ, depth, length);
      // A count can overflow, and an overflown count of none is still none.
      if (each > 0) worstCaseOrgans += count * each;
    }
  }
  const members: number = props.cluster === undefined ? 1 : props.cluster.count;
  return {
    domain: domain.id,
    worstCaseBranches,
    worstCaseOrgans,
    maxBranches: domain.budget.maxBranches,
    maxOrgans: domain.budget.maxOrgans,
    members,
    worstCaseBranchInstances: worstCaseBranches * members,
    worstCaseOrganInstances: worstCaseOrgans * members,
  };
}
