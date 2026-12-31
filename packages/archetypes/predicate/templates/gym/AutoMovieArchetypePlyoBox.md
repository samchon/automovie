# src/templates/gym/AutoMovieArchetypePlyoBox.ts#AutoMovieArchetypePlyoBox.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/gym/gym-parts/declarePlyoBoxPart.ts#declarePlyoBoxPart`. That helper defaults `board` to `0.75 * AutoMovieArchetypeUnits.INCH` and emits one `box` body via `declareStandingBodies` with a holed rectangular `extrusion` for the four `sides`, `lid` and `bottom` boxes weighted by `{ type: "allocated" }`, `dressOf(TRAINING_DRESSES.plyoBox, ...)` drawings on lid and bottom, a `top` rectangle site, and `totalKg: massKg`. All authored dimensions, `board`, `massKg`, `material` and `colors` pass unchanged using only symbolic `MEASURE.times` and `MEASURE.less` expressions; `@automovie/compiler` and `@automovie/geometry` evaluate the holed extrusion, boxes, bounds, site and allocated mass.

- satisfied: true
