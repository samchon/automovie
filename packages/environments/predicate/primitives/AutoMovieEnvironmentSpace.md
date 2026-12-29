# src/primitives/AutoMovieEnvironmentSpace.ts#AutoMovieEnvironmentSpace.compose

## @evidence .agents/skills/contracts/clauses.md#api-composition

`compose` calls only `src/internal/primitives/declareSpace.ts`, which adds `type: "space"` to the input. Places, children, repeats, ports, ways, limits, sights, links and stations are declarations that the compiler reads, and nothing is solved here. The catalog case varies ways, openings, ports, seed, values, draw, bindings, axes, control limits, sights, links, stations, location, layout and children, and `src/internal/test/relations.test.ts`, `src/templates/focus/AutoMovieEnvironmentStations.test.ts` and `src/templates/gate/AutoMovieEnvironmentGate.test.ts` compose nested and repeated spaces through it.

Missing proof: the required `id` is never changed in a controlled pair, so its effect on the declared space and on the paths that read it is unasserted. Cause: the catalog varies optional inputs only. Owner: Environments tests. Repair: compose the same space under two identifiers and assert the identity change and unchanged contents.

- satisfied: false
