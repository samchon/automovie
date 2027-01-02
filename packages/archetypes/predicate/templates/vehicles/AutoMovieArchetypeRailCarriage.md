# src/templates/vehicles/AutoMovieArchetypeRailCarriage.ts#AutoMovieArchetypeRailCarriage.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeRailCarriage.part` delegates to `src/internal/templates/railCarriage/declareRailCarriagePart.ts#declareRailCarriagePart`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Host `Math.ceil`/`Math.floor` calculations were removed; window, seat-row and axle counts are declared with compiler-checked limits and symbolic `AutoMovieArchetypeMeasure` placement expressions, leaving geometry, placement, fit, joints, rolling bands, contact, mass and findings to `@automovie/compiler`, `@automovie/geometry`, `@automovie/kinematics` and `@automovie/physics`; Motions retains animation timing and paths.

- satisfied: true

# src/templates/vehicles/AutoMovieArchetypeRailCarriage.ts#AutoMovieArchetypeRailCarriage.partPlatform

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeRailCarriage.partPlatform` delegates once to `src/internal/templates/railCarriage/declareRailCarriagePlatformPart.ts#declareRailCarriagePlatformPart`, forwarding its authored arguments unchanged. Its recursive relative closure (170 internal modules plus referenced public primitives and templates) imports only `@automovie/interface` and relative declaration modules, has no public-template cycle and calls no other builder's private implementation. The closure composes public primitives `AutoMovieArchetypeBar`, `AutoMovieArchetypeBlade`, `AutoMovieArchetypeBlock`, `AutoMovieArchetypeCase`, `AutoMovieArchetypeCluster`, `AutoMovieArchetypeContact`, `AutoMovieArchetypeContactSurface`, `AutoMovieArchetypeFinish`, `AutoMovieArchetypeHoop`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMatter`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypeOutline`, `AutoMovieArchetypePart`, `AutoMovieArchetypePlate`, `AutoMovieArchetypeSketch`, `AutoMovieArchetypeStone`, `AutoMovieArchetypeTaper`, `AutoMovieArchetypeTurned`, `AutoMovieArchetypeUnits`, `IAutoMovieArchetypeSolid`. It composes public templates `vehicles/AutoMovieArchetypeRailPlatform`. It declares assembled part declarations, contact sites, local frames and ports, symbolic measure relations, matter and weight metadata, passing authored inputs, bindings and references into those declarations. It authors no animation timing or paths, store, local random draw or physics simulation; `@automovie/compiler` compiles the declarations and evaluates draw laws, limits and findings, `@automovie/geometry` evaluates shapes, placement, fit, attachment frames and requested clearance, `@automovie/kinematics` evaluates declared joints, couplings and control ranges, `@automovie/physics` evaluates declared matter, contact, rolling bands and mass metadata, and Motions retains animation timing and paths.

- satisfied: true
