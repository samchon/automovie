# src/templates/gym/AutoMovieArchetypeFloorSlider.ts#AutoMovieArchetypeFloorSlider.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/gym/gym-parts/declareFloorSliderPart.ts#declareFloorSliderPart`. That helper emits one `slider` body via `declareStandingBodies` containing two stacked `roundRod` solids (`base` and `pad`) using symbolic `MEASURE.times(0.5, diameter)` and `MEASURE.less(thickness, base)`, weighted proportionally via symbolic `share` expressions over `MATERIAL_DENSITIES.polyethylene` and `MATERIAL_DENSITIES.foamRubber` against `totalKg: massKg`, with `dressOf(STRENGTH_DRESSES.floorSlider, ...)` drawings and a `tread` round site. Authored `underside`, `topside`, `colors`, `massKg` and optional `friction` (`rig.materials` `pairs`) pass unchanged without local friction, volume or mass solving. `@automovie/compiler`, `@automovie/geometry` and `@automovie/physics` evaluate the solids, mass shares, site and contact friction.

- satisfied: true
