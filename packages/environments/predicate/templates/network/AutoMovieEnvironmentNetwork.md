# src/templates/network/AutoMovieEnvironmentNetwork.ts#AutoMovieEnvironmentNetwork.compose

## @evidence .agents/skills/contracts/clauses.md#api-composition

`compose` calls `src/internal/templates/declareNetwork.ts`, which gives the ordered nodes to public `Space.compose` as children and passes the links unchanged. The direct placement list is empty. Each node keeps its name, space, frame or placement relation, seed, values, bindings, scale, ride and keyed repetitions.

A link states its id, two port paths, direction, support, reach, control, width, height and duration. The template measures no distance, chooses no route and drops no link. An omitted direction or support means both ways on a floor by the public link contract, whatever the network joins.

`resolvePartSpace.ts` in Geometry resolves the endpoints and scopes the control under the child's keys. In `installEnvironment.ts`, `bindRoutes` looks up the fixture that the control names on this occurrence and marks the link closed when that fixture is not open. `planLinkRoute.ts` skips a closed link and compares the load with the width, height and direction of each open one. A shut gate therefore stops its own crossing in both directions, while the sibling copy and every independent path are judged by their own fixtures.

A link with an unknown port gives one finding at its `from` or `to`. The other links and all nodes stay available, and reordering nodes or links changes no name.

- satisfied: true

