# src/primitives/AutoMovieEnvironmentOpening.ts#AutoMovieEnvironmentOpening.betweenRooms

## @evidence .agents/skills/contracts/clauses.md#api-composition

`betweenRooms` calls only its own `src/internal/primitives/declareRoomOpening.ts`. The helper moves `from`, `to` and `edge` into the wall reference, states one `void` fill of the given `width` and `height`, and copies `along`, `sill` and `outline` only when given. The deliberate void therefore stays empty, and the package finds no wall, cut or bound itself. `src/primitives/AutoMovieEnvironmentOpening.test.ts#joins two rooms of a row and two rooms that meet round a corner` checks both wall cases, `src/primitives/AutoMovieEnvironmentOpening.test.ts#gives each input its own effect` varies each input, `src/primitives/AutoMovieEnvironmentOpening.test.ts#keeps its names and its place in the wall when the building moves and turns` checks identity and frame, and `src/primitives/AutoMovieEnvironmentOpening.test.ts#reports an opening without a wall and one wider than its wall beside a sound one` passes both faults through and keeps the sound opening.

All four cases passed in the Environments suite of CI run 52530462064, job 162522273720, at commit 720fe02abb2 (25 files, 340 tests, none failed). Uncommitted edits made after that commit are outside this answer.

- satisfied: true
