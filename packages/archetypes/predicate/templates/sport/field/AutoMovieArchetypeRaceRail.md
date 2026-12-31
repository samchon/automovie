# src/templates/sport/field/AutoMovieArchetypeRaceRail.ts#AutoMovieArchetypeRaceRail.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/sport-field/declareRaceRailPart.ts#declareRaceRailPart`, composing two equal oval halves via `AutoMovieArchetypePart.course` (`circle`, `count: 2`), each combining a `line` course of `stretch` post-and-rail units (`least: 0`, `spacing: { most: spacing }`, `fill` over `stretch`) with a curved `bend` assembly carrying a segmented `torus` rail and a `path` course of capped posts (`cappedPost` finish). It attaches native assembly `draw` via `AutoMovieArchetypeDraw.draw` with `RACE_RAIL_UNITS`, `RACE_RAIL_LIMITS` and the turn-fit constraint (`lap - 2*PI*radius >= 0`), and exposes `start` via `AutoMovieArchetypeContact.point`. All inputs and courses pass unchanged to `@automovie/compiler` and `@automovie/geometry` for repetition, constraint validation, geometry and mass allocation.

- satisfied: true
