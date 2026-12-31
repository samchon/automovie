# src/templates/props/AutoMovieArchetypeInfant.ts#AutoMovieArchetypeInfant.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeInfant.part` delegates directly to `declareInfantPart` in `src/internal/templates/infant/handheld-accessories/declareInfantPart.ts` with `params` and `REFERENCE`. All private helpers live exclusively under `src/internal/templates/infant/`, composing `@automovie/interface` and public `AutoMovieArchetypePart` and `AutoMovieArchetypeSketch`.

`declareInfantPart` resolves `reference`, `BACK_DEFAULT`, `NECK_DEFAULT`, and `params` through `ownSizes` and merges `INFANT_COLORS`. Using symbolic `MEASURE` expressions (`body = length - head`, `bundleKg = totalKg - headMass`), it declares the `bundle` box (forwarding optional `params.squeeze` yield unchanged) and `head` sphere carried by hinge `neck` (`[0, neck]` about `-X`), dressed via `dressPieces`/`INFANT_DRESS`. Sites expose `seat`, `nape`, `back`, `mouth`, and `head`.

The Model Compiler and geometry/physics engines evaluate box/sphere solids, neck hinge motion, optional squeeze yield, mass allocation, and site frames; no local solving, tolerances, hidden repairs, or stores run in this template.

- satisfied: true
