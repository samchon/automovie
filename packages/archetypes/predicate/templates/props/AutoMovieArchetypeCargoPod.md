# src/templates/props/AutoMovieArchetypeCargoPod.ts#AutoMovieArchetypeCargoPod.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeCargoPod.part` delegates to `src/internal/templates/cargo-pod/container-parts/declareCargoPodPart.ts#declareCargoPodPart`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Authored `CARGO_POD_BUILD` fields (`baseWidth`, `capWidth`, `base`, `cap`, `wall`, `floor`, `roof`, `opening` and `handle` including `posts`) flow symbolically into the base, shell, cap and hatch bar-handle geometry with no local solving or simulation. `@automovie/compiler` evaluates symbolic expressions and assemblies; `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates hatch hinge controls; `@automovie/physics` evaluates matter, contact and mass; Motions retains animation timing and paths.

- satisfied: true
