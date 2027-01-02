# src/templates/props/tool/AutoMovieArchetypeShear.ts#AutoMovieArchetypeShear.ringHandle

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeShear.ringHandle` delegates to `src/internal/templates/shear/declareShearRingHandle.ts#declareShearRingHandle`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Authored `rimHeight`, `rimWidth`, `ringBore`, `kg`, `matter`, `holds` and `gripMatter` flow symbolically into the ring-handle tube and geometry with no local solving or simulation. `@automovie/compiler` evaluates symbolic expressions and assemblies; `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates declared joints if any; `@automovie/physics` evaluates matter, contact and mass; Motions retains animation timing and paths.

- satisfied: true

# src/templates/props/tool/AutoMovieArchetypeShear.ts#AutoMovieArchetypeShear.blade

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeShear.blade` delegates to `src/internal/templates/shear/declareShearBlade.ts#declareShearBlade`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Authored `overlap`, `pivotSide`, `bladeLength`, `bladeWidth`, `thickness`, `shankLength`, `handleOffset`, `kg`, `matter` and `handedness` flow symbolically into the emitted blade and shank geometry with no local solving or simulation. `@automovie/compiler` evaluates symbolic expressions and assemblies; `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates declared joints if any; `@automovie/physics` evaluates matter, contact and mass; Motions retains animation timing and paths.

- satisfied: true

# src/templates/props/tool/AutoMovieArchetypeShear.ts#AutoMovieArchetypeShear.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeShear.part` delegates to `src/internal/templates/shear/declareShearPart.ts#declareShearPart`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Authored `overlap`, `rimHeight`, `screw` and `handedness` flow symbolically into the composed ring handles, blades and pivot screw with no local solving or simulation. `@automovie/compiler` evaluates symbolic expressions and assemblies; `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates the blade pivot hinge; `@automovie/physics` evaluates matter, contact and mass; Motions retains animation timing and paths.

- satisfied: true
