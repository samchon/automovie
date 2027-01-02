# src/templates/mechanisms/AutoMovieArchetypeVesselHull.ts#AutoMovieArchetypeVesselHull.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeVesselHull.part` delegates once to `src/internal/templates/vessel-hull/declareVesselHull.ts#declareVesselHull`, forwarding its authored arguments unchanged. Its recursive relative closure (63 internal modules plus referenced public primitives and templates) imports only `@automovie/interface` and relative declaration modules, has no public-template cycle and calls no other builder's private implementation. The closure composes public primitives `AutoMovieArchetypeCoupling`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`. It declares assembled part declarations, joint controls and ranges, rig couplings, passing authored inputs, bindings and references into those declarations. It authors no animation timing or paths, store, local random draw or physics simulation; `@automovie/compiler` compiles the declarations and evaluates draw laws, limits and findings, `@automovie/geometry` evaluates shapes, placement, fit, attachment frames and requested clearance, `@automovie/kinematics` evaluates declared joints, couplings and control ranges, `@automovie/physics` evaluates declared matter, contact, rolling bands and mass metadata, and Motions retains animation timing and paths.

- satisfied: true
