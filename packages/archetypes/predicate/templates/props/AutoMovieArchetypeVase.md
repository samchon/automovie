# src/templates/props/AutoMovieArchetypeVase.ts#AutoMovieArchetypeVase.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates to `src/internal/templates/vase/container-parts/declareVasePart.ts#declareVasePart`, passing `params` and `REFERENCE`. The public template and its reachable helper closure under `src/internal/templates/vase/` import only `@automovie/interface`, public primitives (`AutoMovieArchetypeDraw`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`, `AutoMovieArchetypeSketch`, `AutoMovieArchetypeUnits`), public template `AutoMovieArchetypeShell`, and own helpers. `declareVasePart` reads `VESSEL_BUILDS.vase` via `ownSizes`, builds the vessel cavity and contact sites with `roundVessel`, attaches a symbolic `turnedWall` high-detail profile to `body`, adds a `bodyGrip` contact site at mid-height (`scaled(0.5, size.height)`), and emits the assembly via `declareObjectPart`. Authored `wall`, `floor`, `foot`, `matter`, `diameter`, `height`, and `kg` values pass directly into the declaration with symbolic `AutoMovieArchetypeMeasure` scaling. Geometry, mass allocation, standing bounds, detail meshing, and findings belong to the compiler, geometry, and physics owners without local solving, tolerances, repairs, or stores.

- satisfied: true
