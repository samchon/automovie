# src/templates/ground/AutoMovieEnvironmentGround.ts#AutoMovieEnvironmentGround.compose

## @evidence .agents/skills/contracts/clauses.md#api-composition

`compose` calls `src/internal/templates/declareGround.ts`, which uses only the public `AutoMovieEnvironmentSpace.compose`. It declares one terrain entry carrying the stated `paths` and the landmarks' points as amenities, then one entry per landmark placed `on` its amenity with the optional `by` contact. The compiler finds the ground height. `src/templates/ground/AutoMovieEnvironmentGround.test.ts` checks seeded planting across edits, a covered and an open landmark, and two parcels, and `src/internal/test/relations.test.ts` places a landmark by its base port and reports an absent contact.

Missing proof: every case passes an empty `paths` list, so the input has no shown effect through this function, and no case adds, removes or reorders landmarks to check that the retained ones keep identity and draws. Owner: Environments tests. Repair: compose with a non-empty path and a landmark beside it, then edit the landmark list.

- satisfied: false
