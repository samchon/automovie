# src/primitives/AutoMovieEnvironmentFixture.ts#AutoMovieEnvironmentFixture.placementSet

## @evidence .agents/skills/contracts/clauses.md#api-composition

`placementSet` calls only `src/internal/primitives/declarePlacementSet.ts`, which renames `part` to `use`, wraps a source that is not already a use, and keeps every other placement field. Keyed `copies` stay on the supplied use and nothing is expanded. Its public consumers are `AutoMovieEnvironmentRoom.roomSpace`, `AutoMovieEnvironmentTrack.trackedRideSpace` and `AutoMovieEnvironmentRide.trackedRideSpace`. The catalog case compiles one chair through it and varies nothing.

Missing proof: no case shows that `copies` on a supplied use survive, that adding, removing or reordering names preserves the retained occurrences, that an existing use keeps its `slot`, or that a faulty reference or placement through this function is reported while the rest stands. Cause: `pieces` is the only input and is required, so the catalog has no choice to vary. Owner: Environments tests. Repair: add one case that does those four through this function.

- satisfied: false

# src/primitives/AutoMovieEnvironmentFixture.ts#AutoMovieEnvironmentFixture.piece

## @evidence .agents/skills/contracts/clauses.md#api-composition

`piece` calls only `src/internal/primitives/declareFixture.ts`. It wraps a source that is not already a use as `{ part }`, keeps an existing use as given, defaults `prop` to an empty record so the piece is published as a prop, and passes `relation`, `clear` and the identifier through. It resizes nothing and solves no relation. `src/templates/room/replacements.test.ts#kitchen run takes its pitch from the supplied cabinet` and `src/templates/room/replacements.test.ts#shelf panels leave 20 mm of play when only the box changes` show another supplied part taking effect through `furnishedRoom`, which maps every piece and row through this function. The catalog case varies `prop` and `clear`. `src/executable/cases/layoutRelations.test.ts#a furnished room hangs a wall piece at its stated elevation and reports repeated or empty clearances by name` passes a repeated and an empty clearance through it and reads each at its own path, and `src/internal/test/relations.test.ts#replaces one supplied item inside a keyed relation` passes a too narrow room through and keeps the pieces.

CI run 52530462064, job 162522273720, at commit 720fe02abb2 passed the whole Environments suite (25 files, 340 tests), including these cases. It does not cover later uncommitted edits.

- satisfied: true
