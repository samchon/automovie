# src/templates/sport/equipment/AutoMovieArchetypePogoStick.ts#AutoMovieArchetypePogoStick.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/sport-equipment/declarePogoStickPart.ts#declarePogoStickPart`, composing the hollow `barrel`, `stem`, `handle`, `leftPedal`/`rightPedal` and sliding `plunger` child assembly (`shaft`, `foot`, `foot` site) joined by the `tip` slide over `[0, compression]` via `AutoMovieArchetypePart`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypeContact` and `AutoMovieArchetypeFinish`. High-detail finishes cover barrel, stem, shaft, two-grip handlebar, pedals and treaded foot; exposes `leftGrip`, `rightGrip`, `leftPedal`, `rightPedal` and moving `foot` sites with `totalKg`. All inputs pass unchanged to `@automovie/compiler` and `@automovie/geometry`.

- satisfied: true
