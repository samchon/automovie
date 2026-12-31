# src/templates/work-line/AutoMovieEnvironmentWorkLine.ts#AutoMovieEnvironmentWorkLine.compose

## @evidence .agents/skills/contracts/clauses.md#api-composition

`compose` calls `src/internal/templates/declareWorkLine.ts`, which uses only public `Network.compose`. The stations are nodes in the author's order. Each station after the first contributes one forward link from the waiting port of the station before it to its own. The load is one more node, placed on the first waiting port and optionally by a named port of its own.

The order of the list is the relation that this template expresses. It pairs neighbors by name and computes no distance or height. The type requires two stations. A station's frame, dimensions and contents belong to its own cell, and the load keeps its name, seed, values, bindings, scale, ride and location through `src/internal/templates/childFields.ts`. Its former frame is dropped because the port now places it.

Removing or reordering a station remakes only the links between neighbors, which take the names of their destination stations. The load follows the first station. The compiler reads both port paths in `resolvePartSpace.ts`. A missing waiting port is reported at the links or the placement that name it, and the other stations remain. A missing carrier of a riding load is reported at its `ride`.

`WorkLine.compose and Network.compose follow station edits and retain independent links`, `WorkLine.compose places a reused framed load only by its first waiting port`, `WorkLine.compose keeps the child draw and dimensions when placing a reused child` and `WorkLine.compose resolves the carrying part and port of each child` in `src/internal/test/editedSpaces.test.ts` cover order, the load and faults. `src/internal/test/relations.test.ts` checks load heights and a missing contact.

Links by name and a load placed on a port fulfil the clause in source. Those cases have not run together with the current `Network.compose` on this revision, and independent review and CI are still to come.

- satisfied: true
