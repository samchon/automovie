# src/templates/furniture/AutoMovieArchetypeGarmentStorage.ts#AutoMovieArchetypeGarmentStorage.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeGarmentStorage.part` delegates to `src/internal/templates/garment-storage/declareGarmentStoragePart.ts#declareGarmentStoragePart`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Shoulder midpoints, arm coordinates and tall-section shares are declared via symbolic `AutoMovieArchetypeMeasure` expressions with no local numeric solving or simulation. `@automovie/compiler` evaluates symbolic expressions and assemblies; `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates declared joints if any; `@automovie/physics` evaluates matter, contact and mass; Motions retains animation timing and paths.

- satisfied: true
