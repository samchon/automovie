# src/templates/props/AutoMovieArchetypeMoldedCrate.ts#AutoMovieArchetypeMoldedCrate.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeMoldedCrate.part` delegates to `src/internal/templates/molded-crate/container-parts/declareMoldedCratePart.ts#declareMoldedCratePart`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Authored `MOLDED_CRATE_BUILD` fields (`floor`, `wall`, `hold`, `rail`, `ribs` and `sideRibs`) flow symbolically into drawn rim rails and compiler-expanded rib groups with `counts` bounds, with no local solving or simulation. `@automovie/compiler` evaluates symbolic expressions, groups, counts and constraints; `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates declared joints if any; `@automovie/physics` evaluates matter, contact and mass; Motions retains animation timing and paths.

- satisfied: true
