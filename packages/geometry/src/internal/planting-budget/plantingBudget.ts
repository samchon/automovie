import type {
  IAutoMoviePlantingBudget,
  IAutoMoviePlantingBudgetInput,
  IAutoMoviePlantingStructure,
} from "@automovie/interface";

/**
 * Measure a recipe's complete-tree branch and organ upper counts and optional
 * member products without deriving geometry.
 */
export function plantingBudget(
  props: IAutoMoviePlantingBudgetInput,
): IAutoMoviePlantingBudget {
  const { domain }: typeof props = props;
  const structure: IAutoMoviePlantingStructure = domain.structure;
  const children: number = structure.children.length;
  const spread: number = 1 + structure.lengthJitter;
  let worstCaseBranches: number = 0;
  let worstCaseOrgans: number = 0;
  let level: number = 1;
  let reach: number = structure.length * spread;
  for (let at: number = 0; at < structure.levels; ++at) {
    worstCaseBranches += level;
    for (const { density, minLevel } of domain.organs)
      if (at >= minLevel) worstCaseOrgans += level * Math.floor(density * reach);
    level *= children;
    reach *= structure.lengthRatio * spread;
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
