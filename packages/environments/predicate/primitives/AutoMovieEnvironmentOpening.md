# src/primitives/AutoMovieEnvironmentOpening.ts#AutoMovieEnvironmentOpening.betweenRooms

## @evidence .agents/skills/contracts/clauses.md#api-composition

`betweenRooms` calls only its own `src/internal/primitives/declareRoomOpening.ts`. The helper moves `from`, `to` and `edge` into the wall reference, states one `void` fill of the given `width` and `height`, and copies `along`, `sill` and `outline` only when given. The deliberate void therefore stays empty, and the package finds no wall, cut or bound itself. `src/primitives/AutoMovieEnvironmentOpening.test.ts#joins two rooms of a row and two rooms that meet round a corner` checks both wall cases, `src/primitives/AutoMovieEnvironmentOpening.test.ts#gives each input its own effect` varies each input, `src/primitives/AutoMovieEnvironmentOpening.test.ts#keeps its names and its place in the wall when the building moves and turns` checks identity and frame, and `src/primitives/AutoMovieEnvironmentOpening.test.ts#reports an opening without a wall and one wider than its wall beside a sound one` passes both faults through and keeps the sound opening.

All four direct cases passed in earlier checks. The two faulty openings produced findings while the sound opening remained available.

The `openings.map` callback in `src/primitives/AutoMovieEnvironmentOpening.test.ts` uses the public export from `src/primitives/index.ts`. The input names two rooms. `declareRoomOpening.ts` never infers a filling from `kind`, even for a door. A later installation through `Site.opening` must target that single void without changing the neighbor. The four direct cases do not exercise the changed installation binding. Environments still needs the public installation and bare-wall results together on one reviewed revision.

- satisfied: false
