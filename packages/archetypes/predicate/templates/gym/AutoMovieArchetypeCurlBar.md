# src/templates/gym/AutoMovieArchetypeCurlBar.ts#AutoMovieArchetypeCurlBar.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/gym/gym-parts/declareCurlBarPart.ts#declareCurlBarPart`. That helper builds the bent W-bar rod segments (`middle`, symmetric `inner`, `outer`, `weldedRod` `end`), drawing-only spherical bend joints, `leftInnerGrip`/`rightInnerGrip`/`leftOuterGrip`/`rightOuterGrip` span sites with `{ out, along }` facing frames and `STRENGTH_DRESSES.curlBar` drawings using only symbolic `MEASURE` expressions and `{ function: "sqrt", of: ... }` slant lengths. It passes those solids, sites, the four grip symmetry pairs and sleeve loading parameters to `sleevedFrame`, which constructs both sleeves via `barSleeves` (`AutoMovieArchetypeSleeve.part`), mounts them via `sleevedBar`, wraps the bent frame with `frameKg`, forwards grips/mounts/ends/spins and adds `declareMirrorSymmetry` with `sameParts: ["leftSleeve", "rightSleeve"]`. Authored inputs, `fitSpec`, `clearance`, `leftPlates`, `rightPlates` and `colors` pass unchanged; `@automovie/compiler`, `@automovie/geometry` and `@automovie/physics` evaluate slant expressions, sleeve fits, plate groups, bearings and allocated mass.

- satisfied: true
