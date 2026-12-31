# src/primitives/AutoMovieEnvironmentOpening.ts#AutoMovieEnvironmentOpening.betweenRooms

## @evidence .agents/skills/contracts/clauses.md#api-composition

`betweenRooms` calls only `src/internal/primitives/declareRoomOpening.ts`. It joins `from`, `to` and an optional `edge` into the wall reference and states one `void` fill of the authored width and height. `along`, `sill` and `outline` are copied when given. The opening is thus located by the rooms it joins, never by a coordinate found here.

The hole is deliberately empty and stays so. `kind` is copied as a label and selects neither a filling nor a size, so a door and an arch of one size declare the same void. Filling it is a separate act through `Site.opening`. For that installation, `layPartSpace.ts` in `packages/geometry/src/internal/part-model` cuts the named void, and `layOwn` in `resolvePartSpace.ts` refuses a second installation at the same path as a `duplicate`. The neighboring openings of the level are returned unchanged.

Geometry finds the wall and checks the cut. An unknown room or missing wall is reported at the wall reference, and a hole wider than its wall at the opening, without moving or shrinking the sound ones.

`src/primitives/AutoMovieEnvironmentOpening.test.ts` has four cases. `joins two rooms of a row and two rooms that meet round a corner` covers both walls. `gives each input its own effect` varies every option. `keeps its names and its place in the wall when the building moves and turns` checks identity. `reports an opening without a wall and one wider than its wall beside a sound one` checks both faults. `Opening.betweenRooms keeps a bare opening clear beside one that is installed and posed` in `src/internal/test/controlIsolation.test.ts` fills one of two voids and measures both crossings.

The source accounts for every input and for the single fill. The five cases, independent review and CI are still to be observed on this revision.

- satisfied: true
