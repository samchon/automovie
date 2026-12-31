# src/templates/props/AutoMovieArchetypeBowl.ts#AutoMovieArchetypeBowl.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates to `src/internal/templates/bowl/container-parts/declareBowlPart.ts#declareBowlPart`, passing `params` unchanged. The public template and its reachable helper closure under `src/internal/templates/bowl/` import only `@automovie/interface`, public primitives (`AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`, `AutoMovieArchetypeSketch`), public template `AutoMovieArchetypeShell`, and own helpers. `declareBowlPart` reads the selected model row from `VESSEL_MODELS.bowl` and defaults from `VESSEL_BUILDS.bowl` via `ownSizes`, builds the vessel shell and contact sites with `roundVessel`, attaches a symbolic `turnedWall` high-detail profile, adds the underside `body` contact site oriented with `OBJECT_TURNS.Y_TO_NEG_Y`, and returns the assembly from `declareObjectPart`. All derived radii and offsets remain symbolic `AutoMovieArchetypeMeasure` expressions (`scaled`), and authored `wall`, `floor`, `foot`, `matter`, `diameter`, `height`, and `kg` values pass directly into the declaration. Geometry, mass allocation, standing bounds, high-detail meshing, and findings are evaluated by the compiler, geometry, and physics owners with no local solving, tolerances, repairs, or stores.

- satisfied: true
