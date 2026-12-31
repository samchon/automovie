# src/templates/nature/AutoMovieArchetypeFlower.ts#AutoMovieArchetypeFlower.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/flower/declareFlowerPart.ts#declareFlowerPart`. The helper imports only `@automovie/interface` and public `AutoMovieArchetypeBlock`, `AutoMovieArchetypeContact`, `AutoMovieArchetypeCoupling`, `AutoMovieArchetypeDraw`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart` and `AutoMovieArchetypeTurned`. It composes a four-segment stem chain (`stem0`–`stem3`) wired to real hinge joints (`stem`, `stemBend`, `stemBend2`, `stemBend3`) with `stemBend2Follows`/`stemBend3Follows` couplings, flat stem leaves (`leaf0`… when `form.leaves` is a valid non-negative integer), `rays` at the stem top, `disc` independently mounted on `rays.top`, and `bloomHead` carrying the `bloom` port and face contact. Total stem length subtracts both `rayThickness` and `discThickness`; `draw.limits` validates `height`, `bloom`, `leaf` and `mass`, and `draw.constraints` requires `height` to exceed the tilted bloom half-span (`"The stem rises from the ground to the bloom."`). Geometry and the compiler evaluate solids, hinges, couplings, mass and findings without local solving or stores.

- satisfied: true
