# src/templates/sport/equipment/AutoMovieArchetypePoloMallet.ts#AutoMovieArchetypePoloMallet.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/sport-equipment/declarePoloMalletPart.ts#declarePoloMalletPart`. The helper imports only `@automovie/interface`, public primitives (`AutoMovieArchetypeContact`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`, `AutoMovieArchetypeTurned`), and its own internal helpers (`SPORT_DRAWINGS.ts#SPORT_DRAWINGS`, `SPORT_FRAMES.ts#SPORT_FRAMES`). It declares the leaned cigar `head` strut (measured `headKg`, `poloMalletHead` finish, symbolic `sin(headLean)` lift), cane `shaft` carrying `head` and `face` sites, wound `grip` (`poloMalletGrip` finish), square-loop `sling` path, `grip` and `sling` sites, and optional `whip` free-bend gated behind a counted `link` group (`least: 1`) carrying `head`. Authored dimensions, `headLean`, `headKg`, `massKg`, `whip` parameters and colours pass unchanged without rounding, clamping, throwing, local random draws, tolerances or stores. The compiler and geometry/physics owners evaluate shapes, finishes, free-bend articulation, mass allocation, contact sites and invalid-count findings.

- satisfied: true
