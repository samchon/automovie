# src/templates/stack/AutoMovieEnvironmentStack.ts#AutoMovieEnvironmentStack.compose

## @evidence .agents/skills/contracts/clauses.md#api-composition

`compose` calls `src/internal/templates/declareStack.ts`, which declares one child with a `chain` repeat through public `Space.compose` and adds the author's links. The step between levels is the stated `height` on `y` with no turn. The value is copied into the step and not multiplied by an index, so the height of each level is found by the compiler. The sign is the author's, and a negative height puts the next level below.

The links name ports of the levels by path and keep their conditions and durations. In Geometry's `installEnvironment.ts` each link reads the control of its own level's fixture. A closed crossing on one level leaves the links of the other levels open. A link to a level that does not exist is reported at that link, and the others stay.

`src/internal/templates/childFields.ts` keeps the cell's own fields without its former placement. Members have the path `[cell, key]`, which holds their draw. Removing or reordering keys moves the levels but does not change which contents and draws a key has. `byKey` replaces the contents of one level, and `bindPartSpace.ts` binds only the replacement there.

`Stack.compose links the named levels and keeps the lower level after a bad link`, `Stack.compose keeps the child draw and dimensions when placing a reused child` and `Stack.compose resolves the carrying part and port of each child` in `src/internal/test/editedSpaces.test.ts` cover links, draws and riding cells. `changing stack keeps the valid build and restoration beside a refused state` in `src/internal/test/matrix/namedPlaces.test.ts` covers a state edit. In `src/internal/test/controlIsolation.test.ts`, `Stack.compose closes the crossing of one floor and keeps the other open` walks both floors, and `Stack.compose poses one replaced cell apart from the controls of its siblings` operates each level alone.

One authored step and named links meet the clause, as the source shows. A run of these cases, independent review and CI are separate and not done.

- satisfied: true
