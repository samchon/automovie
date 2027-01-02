# src/templates/props/household/AutoMovieArchetypeVacuumCleaner.ts#AutoMovieArchetypeVacuumCleaner.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeVacuumCleaner.part` delegates to `src/internal/templates/vacuumCleaner/declareVacuumCleanerPart.ts#declareVacuumCleanerPart`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. All `VACUUM_CLEANER_BUILD` fields including `corner`, `roofFront`, `axle`, `axleRoot`, `triggerGap`, `housingWall`, `housingLength` and `housingDrop` flow symbolically via `AutoMovieArchetypeMeasure` into the floor-head shell, wheel axles, trigger and housing geometry with no local solving or simulation. `@automovie/compiler` evaluates symbolic expressions and assemblies; `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates swivel, wheel and trigger controls; `@automovie/physics` evaluates matter, contact, rolling bands and mass; Motions retains animation timing and paths.

- satisfied: true
