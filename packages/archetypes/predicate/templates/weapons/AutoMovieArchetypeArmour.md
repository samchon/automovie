# src/templates/weapons/AutoMovieArchetypeArmour.ts#AutoMovieArchetypeArmour.bone

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeArmour.bone` delegates its declaration through `src/internal/templates/weapons/armourBone.ts#armourBone` and the traced closure composes public declarations `AutoMovieArchetypeContact`, `AutoMovieArchetypeContactSurface`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure` and `AutoMovieArchetypePart`. The recursive relative closure imports only `@automovie/interface` and relative declaration modules, contains no runtime cycle, and calls no other builder's private implementation. Authored inputs, expressions, bindings, slots and references pass unchanged into the emitted template declaration; the source states no animation timing or paths, no local numeric solving, tolerances, random draws, hidden fallbacks or stores, and no physics rule required to construct, dress or pose the result. `@automovie/compiler` compiles the declaration and evaluates symbolic expressions, draws, limits, choices, assemblies and garment cuts; `@automovie/geometry` evaluates shapes, local frames, placement, fit and requested clearance; `@automovie/kinematics` evaluates declared joints, couplings, controls and ranges; `@automovie/physics` evaluates declared matter, contact, mass and band metadata; Motions retains animation timing and paths.

- satisfied: true

# src/templates/weapons/AutoMovieArchetypeArmour.ts#AutoMovieArchetypeArmour.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeArmour.part` delegates to `src/internal/templates/weapons/declareArmourPart.ts#declareArmourPart`, composing `buildAssembly`, `AutoMovieArchetypeContact`, `AutoMovieArchetypeLocalFrame` and `AutoMovieArchetypeMeasure`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Visor, thumb, hand-proportion and brim coefficients are declared as symbolic `AutoMovieArchetypeMeasure` expressions, and optional mail fabric metadata is passed unchanged into `@automovie/interface` `yields` without local calculation or simulation. `@automovie/compiler` evaluates symbolic expressions and assemblies; `@automovie/geometry` evaluates shapes, frames and clearance; `@automovie/kinematics` evaluates hinge controls and ranges; `@automovie/physics` evaluates matter, contact, mass and optional sheet yield metadata; Motions retains animation timing and paths.

- satisfied: true
