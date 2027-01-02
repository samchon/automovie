# src/templates/mechanisms/AutoMovieArchetypeWayPassage.ts#AutoMovieArchetypeWayPassage.way

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeWayPassage.way` delegates once to `src/internal/templates/way-passage/declareWayPassage.ts#declareWayPassage`, forwarding its authored arguments unchanged. Its recursive relative closure (1 internal modules plus referenced public primitives and templates) imports only `@automovie/interface` and relative declaration modules, has no public-template cycle and calls no other builder's private implementation. It returns the authored declaration directly for compiler evaluation. It authors no animation timing or paths, store, local random draw or physics simulation; `@automovie/compiler` compiles the declarations and evaluates draw laws, limits and findings, `@automovie/geometry` evaluates shapes, placement, fit, attachment frames and requested clearance, `@automovie/kinematics` evaluates declared joints, couplings and control ranges, `@automovie/physics` evaluates declared matter, contact, rolling bands and mass metadata, and Motions retains animation timing and paths.

- satisfied: true
