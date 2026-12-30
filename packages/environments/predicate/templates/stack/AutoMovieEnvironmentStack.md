# src/templates/stack/AutoMovieEnvironmentStack.ts#AutoMovieEnvironmentStack.compose

## @evidence .agents/skills/contracts/clauses.md#api-composition

`compose` calls `src/internal/templates/declareStack.ts`, which uses only the public `Space.compose` with a `chain` step of `height` and assigns `links`. `src/internal/test/matrix/modifiers.test.ts` checks the rise and key counts. `Stack.compose links the named levels and keeps the lower level after a bad link` in `src/internal/test/editedSpaces.test.ts` now asserts the routes, a link to a missing level, and a negative `height`, which is a signed step that places the next level below.

`Stack.compose keeps the child draw and dimensions when placing a reused child` in `src/internal/test/editedSpaces.test.ts` checks `src/internal/templates/childFields.ts` on a vertical chain. It reads each level against a fixed-height control after reversing the keys and confirms that a value on `b` leaves `a` unchanged. Scaling the cell by two doubles the seat height.

`Stack.compose resolves the carrying part and port of each child` in `src/internal/test/editedSpaces.test.ts` follows `ride` through `childFields` into `packages/geometry/src/internal/part-model/resolvePartSpace.ts`. The two levels refer to the same seat. A missing part identifies both levels, and a missing port identifies the seat once. Replacing level `b` leaves the ride on the shared child declaration. Geometry previously attributed the ride fault to the cell space or its replacement under `byKey.b.space`. The earlier case passed after the finding moved to the child's `ride` field.

Staging the two levels yields `bay/a` and `bay/b` beside the ground link. Each level owns one solid, including the replacement on `b`. In an earlier comparison, `compiler.staging.compile` returned matching link and solid IDs after restoration and in a fresh compiler.

In earlier checks a signed negative height placed the next level below the first. A missing level broke only the affected route. Doubling the cell scale doubled the seat height.

The child carries its common fields through `childFields.ts` with the keys and `byKey` on a single repeat. Its chain step is the signed Y pitch with identity orientation. All link paths, use conditions and durations remain on the enclosing space. `changing stack keeps the valid build and restoration beside a refused state` in `src/internal/test/matrix/namedPlaces.test.ts` adds a state edit. The earlier placement checks do not verify that edit and a controlled crossing on one floor while another floor remains usable.

- satisfied: false
