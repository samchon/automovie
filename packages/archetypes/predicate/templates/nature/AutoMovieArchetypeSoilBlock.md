# src/templates/nature/AutoMovieArchetypeSoilBlock.ts#AutoMovieArchetypeSoilBlock.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/soilBlock/declareSoilBlockPart.ts#declareSoilBlockPart`. The public file imports only `@automovie/interface` and its own helper; the helper imports only interface types and public `AutoMovieArchetypeBlock`, `AutoMovieArchetypeLocalFrame` and `AutoMovieArchetypePart`. It places a block leaf on a ground frame with a zero-travel slide and advertises the loose joint and all box face ports. Authored sizes, density and measured mass pass unchanged into public matter weight rules; Geometry builds the solid and mass while the compiler binds values and reports invalid dimensions.

- satisfied: true
