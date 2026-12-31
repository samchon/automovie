# src/templates/gym/AutoMovieArchetypeSled.ts#AutoMovieArchetypeSled.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/gym/gym-parts/declareSledPart.ts#declareSledPart`. For `model: "specimen"` it wraps `build` in `specimenPart("sled", { length: "m", width: "m", height: "m", massKg: "kg" }, ...)`; otherwise it reads defaults from `SLED_MODELS[modelKey]`. `build` emits one `sled` body via `declareStandingBodies` with an allocated-weight `base` box, `leftPole` and `rightPole` `roundRod` solids each weighted by `{ type: "measured", kg: poleMass }`, `dressOf(TRAINING_DRESSES.sled, ...)` drawings, `top`/`left`/`right` sites, `declareMirrorSymmetry` pairing `left`/`right` and `totalKg: massKg`. All authored sizes, `poleMass`, `massKg` and `colors` pass unchanged using only symbolic `MEASURE` expressions; `@automovie/compiler` and `@automovie/geometry` evaluate bounds, sites, pole mass and remaining allocated base mass.

- satisfied: true