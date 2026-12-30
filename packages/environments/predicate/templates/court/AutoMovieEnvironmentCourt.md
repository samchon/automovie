# src/templates/court/AutoMovieEnvironmentCourt.ts#AutoMovieEnvironmentCourt.compose

## @evidence .agents/skills/contracts/clauses.md#api-composition

`compose` calls `src/internal/templates/declareCourt.ts`, which uses only the public `AutoMovieEnvironmentSpace.compose` to append a closed `ring` repeat to the middle space. `src/internal/test/matrix/modifiers.test.ts` checks the radius, key removal and reorder and a missing middle support. `Court.compose swaps one bay and retains the middle child` in `src/internal/test/editedSpaces.test.ts` now replaces one bay through `byKey` and keeps the middle's own child and the sibling bays.

The `Court.compose keeps the child draw and dimensions when placing a reused child` case in `src/internal/test/editedSpaces.test.ts` follows `src/internal/templates/childFields.ts` into the ring under the hub. Reversing the keys moves each station around the court but retains its drawn height relative to its base. The override on `b` changes its rise alone.

`Court.compose resolves the carrying part and port of each child` in `src/internal/test/editedSpaces.test.ts` follows `ride` through `childFields` into `packages/geometry/src/internal/part-model/resolvePartSpace.ts`. The court resolves the carrying seat under `hub`. Both `hub/bay/a` and `hub/bay/b` name the missing carrier, while one missing port on `hub/seat` yields one finding. Geometry previously attributed the ride fault to the cell space or its replacement under `byKey.b.space`. The earlier case passed after the finding moved to the child's `ride` field.

The staged links keep the middle space in their names. `hub/bay/a` and `hub/bay/b` each carry one solid. Neither appears again as a rider at the root. In an earlier comparison, `compiler.staging.compile` returned matching link and solid IDs after restoration and in a fresh compiler.

In earlier checks reversing the keys preserved each bay's drawn height. Replacing one bay preserved its siblings and the central child. Each staged bay carried exactly one solid.

The first `Space.compose` keeps the hub's entries, places and existing children before appending the ring. The second preserves the hub's own frame or placement under the outer id. `childFields.ts` retains the cell name, definition, seed, values, bindings, scale, ride and location. The closed Y-axis ring receives the radius, ordered keys and overrides once. The current `src/internal/test/matrix/namedPlaces.test.ts` includes `changing court admits water to a flooding house`. Neither an independent review of the revised matrix nor a public observation of one replaced bay's control with all sibling controls unchanged is recorded.

- satisfied: false
