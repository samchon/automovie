# src/templates/gym/AutoMovieArchetypeClimbingRope.ts#AutoMovieArchetypeClimbingRope.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/gym/gym-parts/declareClimbingRopePart.ts#declareClimbingRopePart`. That helper builds two `declareStandingBodies` assemblies from symbolic `MEASURE` expressions and `SUSPENDED_COLORS`/`SUSPENDED_DRESSES`: `lying` (one `rope` body with vertical `roundRod`, `strutBetween` floor `tail`, `anchor` point site and `line` span site) and `clear` (`anchor`, `swung` and `rope` bodies linked by `swing` and `sway` hinges with `[-90, 90]` ranges, `anchor` and `line` sites). It combines both conditionally in `AutoMovieArchetypePart.assemble` with `when` options `clear` and `lying` and variant forwarding through `forwarded`, then mounts the assembly via `AutoMovieArchetypePart.use` inside `AutoMovieArchetypePart.assemble` with `chosenBySize` using `dimension: "ropeOnFloor"` and `size: MEASURE.most(slack, 0)`. No floor-contact solving, branching evaluation or mass distribution runs locally; `@automovie/compiler` and `@automovie/geometry` select the active branch from `ropeOnFloor`, enforce limits, place frames and allocate `totalKg`.

- satisfied: true
