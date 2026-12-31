# src/templates/gym/AutoMovieArchetypeDumbbell.ts#AutoMovieArchetypeDumbbell.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/gym/gym-parts/declareDumbbellPart.ts#declareDumbbellPart`. That helper emits one `dumbbell` body via `declareStandingBodies` containing a steel `handle` `roundRod` weighted by `{ type: "density", kgPerM3: MATERIAL_DENSITIES.steel }`, symmetric `leftHead` and `rightHead` `roundRod` solids weighted by `{ type: "allocated" }`, `dressOf(LOAD_DRESSES.dumbbell, ...)` drawings, a `grip` span site with `holds: { turnX: { type: "open" } }`, and assembly `totalKg: massKg`. All authored sizes (`handle`, `diameter`, `headDiameter`, `headWidth`), `massKg`, `material` and `colors` pass through as literals or symbolic `MEASURE.times`/`MEASURE.plus` expressions; no volume, head-mass subtraction or placement validation executes locally. `@automovie/compiler` and `@automovie/geometry` evaluate the rods, site frame, density-weighted handle mass and remaining allocated head mass.

- satisfied: true
