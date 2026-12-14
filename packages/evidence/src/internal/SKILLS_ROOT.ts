/**
 * Names a production's skills tree relative to its own directory.
 *
 * A standalone production holds its bundled contracts here; a workspace
 * production holds them in the tree the configuration's `skills` option points
 * at. Either way the production's own `work` and `language` contracts live in
 * its `docs/contracts`, never in a skills tree; this tree's
 * `contracts/story/{work,language}` is the retired location
 * assertProductionContractLayout refuses.
 */
export const SKILLS_ROOT: string = ".agents/skills";
