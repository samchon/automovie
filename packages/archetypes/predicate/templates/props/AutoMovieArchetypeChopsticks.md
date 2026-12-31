# src/templates/props/AutoMovieArchetypeChopsticks.ts#AutoMovieArchetypeChopsticks.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` forwards authored kind, dimensions, spread, mass and colours to `src/internal/templates/chopsticks/declareChopsticksPart.ts#declareChopsticksPart`. The helper composes public `AutoMovieArchetypeBar.straight` wooden leaves on a frame rig with symbolic `AutoMovieArchetypeMeasure` hold, radius, tip and pivot offsets, mounts the single stick or both sticks with `fixed` joins, and for pairs adds the `closed`/`open` pivot frames connected by a public `AutoMovieArchetypePart.hinge` (`pinch`, `[0, spread]`) published under `controls.pinch`. Shared or weighed `AutoMovieArchetypeMatter` carries the mass rule, and `grip`, `tips` and `index` are exported explicitly. No legacy model or private helper is imported; the compiler and engine evaluate bars, hinge motion, matter and sites.

- satisfied: true
