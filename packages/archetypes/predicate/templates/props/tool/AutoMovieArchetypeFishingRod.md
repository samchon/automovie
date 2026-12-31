# src/templates/props/tool/AutoMovieArchetypeFishingRod.ts#AutoMovieArchetypeFishingRod.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/fishingRod/declareFishingRodPart.ts#declareFishingRodPart`. The helper imports only `@automovie/interface` and public `AutoMovieArchetypeContact`, `AutoMovieArchetypeDraw`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart` and `AutoMovieArchetypeTurned`. It wires the `bend` control directly to a real hinge joint on the tapered `blank` (no standalone channel), adds `draw.limits` for `length`, `shaftDiameter` and `bend`, and omits `root.grip` to forward `handle.grip` with a slot demand when `params.handle` is supplied. Geometry and the compiler evaluate solids, hinges, mass and findings without local solving or stores.

- satisfied: true
