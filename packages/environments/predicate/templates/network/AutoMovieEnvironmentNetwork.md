# src/templates/network/AutoMovieEnvironmentNetwork.ts#AutoMovieEnvironmentNetwork.compose

## @evidence .agents/skills/contracts/clauses.md#api-composition

`compose` calls `src/internal/templates/declareNetwork.ts`, which uses only the public `AutoMovieEnvironmentSpace.compose` for the child nodes and assigns `links` as written. It selects no route and measures no distance. `src/internal/test/matrix/modifiers.test.ts` checks the two directed route lengths as the network turns and changes, and `src/internal/test/catalogCoverage.test.ts#keeps the two legs of a detour when the direct link closes` checks independent routes.

Missing proof: no case adds, removes, reorders or replaces a node by name to check the retained members, and no link naming a missing port is passed through this function to read the finding beside the surviving routes. Owner: Environments tests. Repair: add both edits and one unknown port to a case that composes through this function.

- satisfied: false
