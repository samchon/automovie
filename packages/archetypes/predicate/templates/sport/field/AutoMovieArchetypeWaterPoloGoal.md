# src/templates/sport/field/AutoMovieArchetypeWaterPoloGoal.ts#AutoMovieArchetypeWaterPoloGoal.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/sport-field/declareWaterPoloGoalPart.ts#declareWaterPoloGoalPart`, declaring `crossbar` (`tubeX`), `rearRail`, paired `post-*` (`tubeY`), `float-*` (`roundedFloat`), `topStay-*`, `rearStay-*` (anchored at `build.stay.foot`), and four net panels (`net-left`, `net-right`, `netTop`, `netBack`) sized from `twine = 2 * build.cord` through `src/internal/templates/sport-field/buildAssembly.ts#buildAssembly`. Stiff nets emit transparent collider panels paired with `pattern` `strings` drawings using `build.rows` and `build.columns`; measured `mesh` nets emit yielding `sheet` leaves weighted by `mesh.weight / twine`, joined at hem ports with `hemCrossbar`, `hemRail`, `hemPost*`, `hemTop*` and `hemRear*` sites, and carrying their matching `*Strings` drawing leaf via a `carry` support port. Authored dimensions, build sizes, mesh data, colors and `mouth` opening pass unchanged to `@automovie/compiler`, `@automovie/geometry` and `@automovie/physics` for geometry, slope/tilt evaluation, sheet draping and mass allocation.

- satisfied: true
