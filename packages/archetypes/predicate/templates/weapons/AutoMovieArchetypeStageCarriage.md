# src/templates/weapons/AutoMovieArchetypeStageCarriage.ts#AutoMovieArchetypeStageCarriage.wheel

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`wheel` delegates directly to `src/internal/templates/weapons/declareStageWheelPart.ts#declareStageWheelPart`, composing `felloe`, outer iron `tire` band colored by `colors.iron`, hollow `nave`, a counted spoke group (`index: "spoke"`, `least: 3`, `most: 1024`, default `spokes: 14`) placing radial `spokeLeaf` tubes of radius `spokeRadius` onto frame `spokeMount-{spoke.number}` ports using symbolic `AutoMovieArchetypeMeasure.sin`/`cos`, the `rim` grip site and the axle `base` port via `src/internal/templates/weapons/buildAssembly.ts#buildAssembly`. Authored `radius`, `boreRadius`, `width`, `naveRadius`, `naveLength`, `spokeRadius`, `spokes`, `colors.wood`, `colors.tire`, `colors.iron` and `kg` pass unchanged. Geometry, group expansion, mass allocation and findings belong to Compiler, Geometry and Physics.

- satisfied: true

# src/templates/weapons/AutoMovieArchetypeStageCarriage.ts#AutoMovieArchetypeStageCarriage.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/weapons/declareStageCarriagePart.ts#declareStageCarriagePart`, which composes public `AutoMovieArchetypePart` assembly, frame, leaf, use, fixed and hinge constructors with `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypeContact.face` and `AutoMovieArchetypeMatter.weighed`. Authored `track`, `axleRadius`, `chassisWidth`, `chassisHeight`, `chassisLength`, `cradleHeight`, `cradleLength`, `cradleKg`, `elevationRange`, `wheelRadius`, `wheelWidth`, `chassisMatter`, `cradleMatter`, `treadMatter`, `shoulder`, `kg` and optional `displayTrim` pass unchanged. Supplied `leftWheel` and `rightWheel` declarations mount on the endless-hinge `leftSpin` and `rightSpin` axle frames, forward their `rim` sites as `leftRim` and `rightRim`, and expose `leftRoad`/`rightRoad` rolling bands and the `elevation` hinge carrying `cradle` and `propMount`. All geometry, mass allocation, rolling constraints and findings remain with the compiler and its geometry, physics and kinematics owners.

- satisfied: true
