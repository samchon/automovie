# src/templates/gym/AutoMovieArchetypeBoxingGlove.ts#AutoMovieArchetypeBoxingGlove.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/gym/gym-parts/declareBoxingGlovePart.ts#declareBoxingGlovePart`. For `weight: "specimen"` it wraps `build` in `specimenPart("boxingGlove", { massKg: "kg" }, ...)` so missing specimen mass reaches the compiler as an authored limit; otherwise it passes `input.massKg` or `BOXING_GLOVE_WEIGHTS[weightKey].mass`. `build` reads defaults from `BOXING_GLOVE_BANDS` (via `bandMiddle`), `BOXING_GLOVE_FORM` and `TRAINING_COLORS.boxingGlove`, computes only symbolic `MEASURE` corner offsets and interpolation expressions, and emits one `glove` body through `declareStandingBodies` with lofted `fist` and `cuff` solids, a rounded `strut` `thumb` with `THUMB_DRESS` (`turnedForm`), `wear` point site, `face` rectangle site and `totalKg`. Both `fist` and `cuff` attach `AutoMovieArchetypeSketch.sweep` high-detail drawings using `superellipse` stations over two-point spines. No loft meshing, sizing check or mass distribution runs locally; `@automovie/compiler` and `@automovie/geometry` evaluate the lofts, sweeps, specimen limits, sites and allocated mass.

- satisfied: true
