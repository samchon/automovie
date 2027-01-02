# src/templates/furniture/AutoMovieArchetypeHospitalBed.ts#AutoMovieArchetypeHospitalBed.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeHospitalBed.part` delegates to `src/internal/templates/hospital-bed/declareHospitalBedPart.ts#declareHospitalBedPart`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Caster dimensions, deck height range, chassis offsets and telescopic column spacing are declared via symbolic `AutoMovieArchetypeMeasure` expressions with no local solving or simulation. `@automovie/compiler` evaluates symbolic expressions and assemblies; `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates backrest, knee, lift and rail controls; `@automovie/physics` evaluates matter, contact, rolling bands and mass; Motions retains animation timing and paths.

- satisfied: true
