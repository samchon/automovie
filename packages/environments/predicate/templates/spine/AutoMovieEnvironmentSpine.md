# src/templates/spine/AutoMovieEnvironmentSpine.ts#AutoMovieEnvironmentSpine.compose

## @evidence .agents/skills/contracts/clauses.md#api-composition

`compose` calls `src/internal/templates/declareSpine.ts`, which uses only the public `Space.compose` with one `path` repeat; arc positions are the compiler's. `src/internal/test/matrix/modifiers.test.ts` checks spacing, carried reorder and two thousand keys. `Spine.compose rejects invalid spacing and short courses beside another child` in `src/internal/test/editedSpaces.test.ts` now reads a negative spacing, a short course and a degenerate one reported at the repeat with the sibling unchanged.

`Spine.compose keeps the child draw and dimensions when placing a reused child` in `src/internal/test/editedSpaces.test.ts` checks the options passed through `src/internal/templates/childFields.ts` to the path. Swapping the keys preserves each drawn rise, and binding a rise of 1.5 m instead of supplying 1 m raises the seat by 0.5 m.

`Spine.compose resolves the carrying part and port of each child` in `src/internal/test/editedSpaces.test.ts` follows `ride` through `childFields` into `packages/geometry/src/internal/part-model/resolvePartSpace.ts`. The path repeat names riders `bay/a` and `bay/b` separately for a missing part. The absent port on `seat` produces one finding. Each failed edit preserves the placed row and its draws. Geometry previously attributed the ride fault to the cell space or its replacement under `byKey.b.space`. The earlier case passed after the finding moved to the child's `ride` field.

The two copies along the path reach the staged body as `bay/a` and `bay/b`. Each carries one solid even though the two copies use the same port. In an earlier comparison, `compiler.staging.compile` returned matching link and solid IDs after restoration and in a fresh compiler.

In earlier checks invalid spacing and a short course left the independent child in place. Reordering preserved the rise attached to each key. The binding change raised the seat by 0.5 m.

The placement has one child with a `path` repeat and no direct parts. The course and spacing pass through even if the path is short. `childFields.ts` keeps the cell name, space, seed, values, bindings, scale, ride and location. The ordered keys and `byKey` stay on the repeat. `turned spine carries local up round the rim of a rotating ring` in `src/internal/test/matrix/namedPlaces.test.ts` adds a changing orientation to the earlier straight and carried cases. There is no result on this revision for those controls together or for operating just one keyed child.

- satisfied: false
