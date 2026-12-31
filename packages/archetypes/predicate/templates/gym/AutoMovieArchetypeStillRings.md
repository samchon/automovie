# src/templates/gym/AutoMovieArchetypeStillRings.ts#AutoMovieArchetypeStillRings.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/gym/gym-parts/declareStillRingsPart.ts#declareStillRingsPart`. That helper fills omitted dimensions from `STILL_RINGS_BANDS` (via `bandMiddle`) and `STILL_RINGS_REFERENCE`, derives `SECTION` symbolically via `MEASURE.less(4, MEASURE.times(2, MEASURE.root(3)))`, and emits `frame` plus symmetric `Swinging`/`Swaying`/`Ring` chains via `declareStandingBodies`: overhead beam, posts, feet, `strutBetween` braces and guy cables, `Pivot`/`Sway`/`Twist` hinges, `cable` (`cableKg`), `strap` (`strapKg`), segmented `torus` `ring` (`ringKg`, `SECTIONS = 12`), `leftGrip`/`rightGrip` span sites, `dressOf(SUSPENDED_DRESSES.stillRings, ...)` drawings, `declareMirrorSymmetry` with opposed sway/twist joints and `totalKg: massKg`. No trigonometry, cable-length solving or mass subtraction runs locally; `@automovie/compiler` and `@automovie/geometry` evaluate the symbolic ring chord, torus, hinges, struts, sites and allocated frame mass.

- satisfied: true