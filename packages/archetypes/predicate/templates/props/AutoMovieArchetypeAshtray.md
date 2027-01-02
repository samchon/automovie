# src/templates/props/AutoMovieArchetypeAshtray.ts#AutoMovieArchetypeAshtray.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeAshtray.part` delegates to `src/internal/templates/ashtray/declareAshtrayPart.ts#declareAshtrayPart`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. All `ASHTRAY_BUILD` fields (`wall`, `floor`, `foot`, `material`, `roughness`, `notches`) flow symbolically into the emitted vessel and matter declaration with no local solving or simulation. `@automovie/compiler` evaluates symbolic expressions and assemblies; `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates declared joints if any; `@automovie/physics` evaluates matter, contact and mass; Motions retains animation timing and paths.

- satisfied: true
