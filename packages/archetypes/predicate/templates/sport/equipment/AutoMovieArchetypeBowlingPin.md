# src/templates/sport/equipment/AutoMovieArchetypeBowlingPin.ts#AutoMovieArchetypeBowlingPin.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates to `src/internal/templates/sport-equipment/declareBowlingPinPart.ts#declareBowlingPinPart`. The helper composes `@automovie/interface` declarations and public primitives (`AutoMovieArchetypeContact`, `AutoMovieArchetypeDraw`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`, `AutoMovieArchetypeSketch`, `AutoMovieArchetypeTurned`, `AutoMovieArchetypeUnits`), including a `sizes` choice (`published` USBC figures/mass band vs `specimen` authored positive limits), neck-over-belly and top-over-neck constraints, the 6-piece USBC turned profile (`foot` with `AutoMovieArchetypeSketch.revolve` drawing, `lower-band`, `neck`, `upper-band`, `head`, and rounded `crown` tube), and `grip`, `belly` and `rest` sites. All geometry, draw validation, placement, mass, contact, fit and clearance evaluation is left to the compiler and geometry/physics owners; no local numerical evaluation, tolerance, random draw, fallback repair, alias or store is used.

- satisfied: true
