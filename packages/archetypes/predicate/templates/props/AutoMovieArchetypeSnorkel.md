# src/templates/props/AutoMovieArchetypeSnorkel.ts#AutoMovieArchetypeSnorkel.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeSnorkel.part` delegates once to `src/internal/templates/props-equipment/handheld-accessories/declareSnorkelPart.ts` with `params` and `REFERENCE`. `declareSnorkelPart` resolves `ownSizes` over `TUBE_DEFAULTS` merged with `reference` (tracking `params.build` as a mass change), merges `params.build` over `SNORKEL_BUILD` (`way`, `mouthpiece`) and `params.colors` over `SNORKEL_COLORS`, and derives airway outer/inner radii, wall thickness, band stations, chamber height and mouthpiece reach solely with symbolic `MEASURE` expressions. It declares `barrel`, `coupling`, `keeper`, `guard` (`rodPiece` with bore preserving the airway), partial-arc `tube` `chamber` oriented by `facing`, `drain` (`rodPiece`), and `mouthpiece` (`rodBetween`), dressed via `dressPieces` with `SNORKEL_DRESS.assembly`, and publishes `wear` and `top` through `declareObjectPart`. All helpers reside inside `src/internal/templates/props-equipment/`, `@automovie/interface`, public primitives and public templates without cycles or cross-builder private imports. No local solver, tolerance, random draw or store runs; faulty inputs pass unchanged to the compiler and engine owners, which evaluate geometry, mass and clearance.

- satisfied: true
