# src/templates/focus/AutoMovieEnvironmentFocus.ts#AutoMovieEnvironmentFocus.compose

## @evidence .agents/skills/contracts/clauses.md#api-composition

`compose` calls `src/internal/templates/declareFocus.ts`, which uses only the public `AutoMovieEnvironmentRoom.furnishedRoom` and declares the stations' `outline` relation toward the focus. Each room piece goes through `Fixture.piece` and `src/internal/primitives/declareFixture.ts`. The compiler solves the outline and positions. `src/templates/focus/AutoMovieEnvironmentFocus.test.ts` checks a cylinder and three changing sizes, and `src/templates/focus/AutoMovieEnvironmentStations.test.ts` covers keyed replacement and a missing anchor through this function.

In earlier checks the cylinder and size changes moved the stations through their declared outline relation.

`focus.id` supplies the target. `stations.relation` keeps the ordered keys, replacements, gap, clearance and spacing. Both models flow through `Room.furnishedRoom` and the shared fixture source mapping. `src/templates/focus/AutoMovieEnvironmentStations.test.ts` compares the ordered seat paths and the height of the replaced seat at key `b`. Environments still needs confirmation of the revised source mapping and of sibling control states when one keyed seat changes.

- satisfied: false
