# src/templates/props/AutoMovieArchetypeLight.ts#AutoMovieArchetypeLight.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeLight.part` delegates to `src/internal/templates/light/declareLightPart.ts#declareLightPart`, composing public `AutoMovieArchetypeCandle`, `AutoMovieArchetypeFireTorch`, `AutoMovieArchetypePendantLamp`, `AutoMovieArchetypeStandingLamp` and `AutoMovieArchetypeLantern`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Unused `swayDrop`/`swayRise` dimension keys were removed from `AutoMovieArchetypeLight.Dimension` so every accepted dimension flows into its selected lamp declaration with no local solving or simulation. `@automovie/compiler` evaluates symbolic expressions and draws; `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates declared lamp joints; `@automovie/physics` evaluates matter, contact and mass; Motions retains animation timing and paths.

- satisfied: true
