# src/templates/nature/AutoMovieArchetypeShrub.ts#AutoMovieArchetypeShrub.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/shrub/declareShrubPart.ts#declareShrubPart`. The helper imports only `@automovie/interface` and public `AutoMovieArchetypeDraw`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart` and `AutoMovieArchetypeTurned`. It composes an ellipsoidal crown shell above `crownBase` and turned main stems each wired to a real hinge joint (`stem${i}`) at the ground with `stem${i}Heart` ports (no standalone channels). `draw.limits` validates `height`, `width`, `mass`, `stems` (`1..32`), `crownBase` in `(0, 1)` and `stemHeart` in `(0, 1)`, emitting zero stem members for invalid counts. Geometry and the compiler evaluate solids, hinges, bounds, mass and findings without local solving or stores.

- satisfied: true
