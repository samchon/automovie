/**
 * Names the tree of a production's own contracts, relative to its directory.
 *
 * The `work` and `language` families a production adopts live here directly,
 * with no `story` level, so `work/discovery/results.md` is the file
 * `docs/contracts/work/discovery/results.md` and is cited by that same
 * family-qualified address. They sit beside the production's other documents
 * rather than in a skills tree, so a workspace's shared `.agents/skills` holds
 * only bundled contracts.
 */
export const PRODUCTION_CONTRACTS: string = "docs/contracts";
