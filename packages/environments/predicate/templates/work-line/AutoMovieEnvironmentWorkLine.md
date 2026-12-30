# src/templates/work-line/AutoMovieEnvironmentWorkLine.ts#AutoMovieEnvironmentWorkLine.compose

## @evidence .agents/skills/contracts/clauses.md#api-composition

`compose` calls `src/internal/templates/declareWorkLine.ts`, which uses only the public `Network.compose`, links consecutive waiting ports and places the load on the first. `src/internal/test/relations.test.ts` checks load heights and a missing contact. The case `WorkLine.compose and Network.compose follow station edits and retain independent links` in `src/internal/test/editedSpaces.test.ts` now adds, removes and reorders stations and checks that links and the load follow the order.

`WorkLine.compose places a reused framed load only by its first waiting port` and `WorkLine.compose keeps the child draw and dimensions when placing a reused child` in `src/internal/test/editedSpaces.test.ts` check `src/internal/templates/childFields.ts`. The waiting port replaces a previous placement frame. Changing the seed changes the load, a named binding raises its seat, and doubling the scale changes the seat height from 0.5 to 1 m.

`WorkLine.compose resolves the carrying part and port of each child` in `src/internal/test/editedSpaces.test.ts` follows `ride` through `childFields` into `packages/geometry/src/internal/part-model/resolvePartSpace.ts`. The load rides `left/seat` at `top`. A missing seat or port gives one finding on the ride field of the load, while the station links and load placement remain available. Restoring the ride recovers the original result. This single-child case passed in earlier checks.

With the load attached to `left/seat`, staging creates one link `bay` with one solid beside the ground link. The two stations do not become riders. In an earlier comparison, `compiler.staging.compile` returned matching link and solid IDs after restoration and in a fresh compiler.

In earlier checks the framed load kept a single placement at the first waiting port. Reordering the stations updated the links and moved the load. Doubling the scale changed the seat height from 0.5 to 1 m.

Each directed link takes the destination cell's name and the preceding and current `[cell.name, wait]` tuples. The load's optional `by` names its own mount on the first waiting port. `childFields.ts` excludes old placement fields and preserves the child name, space, bindings, values, seed, scale, ride and location. A missing port stays on its link. The revised `editedSpaces.test.ts` compares both directed arcs, drawings and placements of the independent network after that fault. The source and consuming `Network.compose` need a shared run on this revision.

- satisfied: false
