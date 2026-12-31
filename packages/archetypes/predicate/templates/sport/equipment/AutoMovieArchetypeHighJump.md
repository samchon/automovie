# src/templates/sport/equipment/AutoMovieArchetypeHighJump.ts#AutoMovieArchetypeHighJump.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates to `src/internal/templates/sport-equipment/declareHighJumpPart.ts#declareHighJumpPart`, composing a `AutoMovieArchetypeDraw` block (World Athletics TR26/TR27/TR28 bands and limits gated on an explicit `kind`, owned-part positive limits, `setback >= 0`, and a `parts` choice rejecting foreign dimensions such as `boxDepth` on `highJump`), `leftBase`/`rightBase` (`sheetY`), `leftUpright`/`rightUpright` (`cappedPost`), either flat `leftSupport`/`rightSupport` plates (`sheetY`) or `leftArm`/`rightArm`, `leftPeg`/`rightPeg` and `leftBacking`/`rightBacking` tubes (bar finish), optional `crossbar` via `declareCrossbarPart` (with `barOff` fragment and optional `dislodge` -> `flight.outcome.fracture`), and optional sloped convex planting box (`boxFloor`, `boxStop`, `leftBoxSide`, `rightBoxSide`) bound under a native `vaultBox` `IAutoMovieModelDraw` declaring the `boxRun` law. All geometry, draw/law evaluation, fracture handling, placement, mass allocation and findings remain with the compiler and its geometry and physics owners; no local numerical evaluation, fallback repair, alias or store is used.

- satisfied: true

# src/templates/sport/equipment/AutoMovieArchetypeHighJump.ts#AutoMovieArchetypeHighJump.crossbarPart

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`crossbarPart` delegates to `src/internal/templates/sport-equipment/declareCrossbarPart.ts#declareCrossbarPart`, composing a shortened `rod` tube (banded finish) with half-round extruded `leftEnd`/`rightEnd` end pieces flat at `y = 0`, `totalKg: barKg`, and an open-turn `bar` grip site along X. Authored `kind`, `length`, `diameter`, `endLength`, `endWidth`, `barKg` and `colors` pass unchanged to the compiler, which evaluates the geometry and mass.

- satisfied: true
