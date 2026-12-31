# src/templates/props/household/AutoMovieArchetypeVacuumCleaner.ts#AutoMovieArchetypeVacuumCleaner.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/vacuumCleaner/declareVacuumCleanerPart.ts#declareVacuumCleanerPart`. The public file imports only `@automovie/interface` and its own helper; the helper imports only interface types and public `AutoMovieArchetypeBar`, `AutoMovieArchetypeBandRoll`, `AutoMovieArchetypeContact`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart` and `AutoMovieArchetypeTurned`. It declares the head, wheels, wand, canister, loop and trigger as public primitives on frames, wires `wheelSpin`, `neckHinge` and `powerTrigger` joints and rolling bands, and forwards public sites and controls. Derived positions, dimensions and trigger travel are symbolic `Measure` expressions; Geometry builds the shapes, axes, bands and poses, while the compiler resolves values and reports invalid dimensions. Written cases `src/templates/props/household/AutoMovieArchetypeVacuumCleaner.test.ts#vacuum cleaner stands on its head and wheels at its reference size and mass` and `#vacuum cleaner carries its trigger along the wand and reports faulty sizes` cover size, mass, sites, controls, motion and faults and are unexecuted here.

- satisfied: true
