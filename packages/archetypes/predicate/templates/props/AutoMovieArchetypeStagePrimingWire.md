# src/templates/props/AutoMovieArchetypeStagePrimingWire.ts#AutoMovieArchetypeStagePrimingWire.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeStagePrimingWire.part` delegates once to `src/internal/templates/props-equipment/stage-prop-parts/declareStagePrimingWirePart.ts` with `params` and `REFERENCE`. `declareStagePrimingWirePart` resolves `ownSizes` over `PRIMING_WIRE` (`length = MEASURE.plus(ring, field)`, `wire`, `ring`) and `reference.mass` (tracking `params.pointLength` as a mass change), merges `params.colors` over `STAGE_PRIMING_WIRE_COLORS`, and defaults `pointLength` via `HAND_TOOL_SHARES.primingWire.pointLength` using symbolic `MEASURE` expressions. It declares `ring` (`stand-forms/torusPiece` tilted `-90` about Z) and `stem` (`turnedPiece` tapering to `0` over `pointLength`), and publishes `grip` and `face` sites through `declareObjectPart`. All helpers reside inside `src/internal/templates/props-equipment/`, `@automovie/interface`, public primitives and public templates without cycles or cross-builder private imports. No local solver, tolerance, random draw or store executes; faulty inputs pass unchanged to the compiler and engine owners, which evaluate geometry, mass and clearance.

- satisfied: true
