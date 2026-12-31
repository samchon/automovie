# src/templates/gym/AutoMovieArchetypeRing.ts#AutoMovieArchetypeRing.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/gym/gym-parts/declareRingPart.ts#declareRingPart`. That helper fills defaults from `RING_GUIDE` and `SUSPENDED_COLORS.ring`, calls `declareRopeLevels(levels)` to produce symbolic `highest` and per-level grip enablement expressions, scales rope heights symbolically with `MEASURE` and `quotient`, constructs each side rope through `saggingSpan` (`wire: true`, optional `give`, nested `grip` `solidGroups` with `enabled: grips[k]`), adds the `platform` box, `canvas` site, four corner posts and `strutBetween` corner ties with `dressOf(SUSPENDED_DRESSES.ring, ...)`, and emits the assembly via `declareStandingBodies` with `totalKg: massKg` and optional `bends`. Each tie use carries the symbolic `enabled: { operator: ">", left: apron, right: postInset }` guard so post-inset binding stays with the compiler. `@automovie/compiler` and `@automovie/geometry` evaluate rope levels, tie guards, bends, sites and allocated mass.

- satisfied: true
