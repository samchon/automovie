# src/templates/work-line/AutoMovieEnvironmentWorkLine.ts#AutoMovieEnvironmentWorkLine.compose

## @evidence .agents/skills/contracts/clauses.md#api-composition

`compose` calls `src/internal/templates/declareWorkLine.ts`, which uses only the public `AutoMovieEnvironmentNetwork.compose`. It declares one `forward` link between the waiting ports of each consecutive pair of stations, named after the later station, and places the load `on` the first port with the optional `by` contact. No route or contact is computed here. `src/internal/test/relations.test.ts#places supplied loads and landmarks by their base ports` checks two load heights, the contact and a missing contact with the line kept.

Missing proof: no case adds, removes or reorders stations, so it is unshown that the links follow the new order and the retained cells keep identity. Owner: Environments tests. Repair: compose the same stations in edited orders and assert the links and cells.

- satisfied: false
