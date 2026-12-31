# src/templates/props/tool/AutoMovieArchetypeSpinningRod.ts#AutoMovieArchetypeSpinningRod.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/spinningRod/declareSpinningRodPart.ts#declareSpinningRodPart`. The helper imports only `@automovie/interface` and public `AutoMovieArchetypeContact`, `AutoMovieArchetypeCoupling`, `AutoMovieArchetypeDraw`, `AutoMovieArchetypeHoop`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart` and `AutoMovieArchetypeTurned`. It wires `crank` and `rotor` directly to endless hinge joints coupled by `rotorFollows`, wires optional `bow` directly to a hinge joint on `rod`, emits `guide${i}` line-guide hoops under `draw.limits.guides`, and mounts a supplied `handle` on the `grip` slot (leaving `rod` intact) while omitting `root.grip` and forwarding `grip.grip`. Geometry and the compiler evaluate solids, hinges, couplings, mass and findings without local solving or stores.

- satisfied: true
