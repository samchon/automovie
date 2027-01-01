# src/templates/animals/AutoMovieArchetypePackLoad.ts#AutoMovieArchetypePackLoad.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/pack-load/declarePackLoadPart.ts#declarePackLoadPart`, which composes `@automovie/interface`, public primitives, the public `AutoMovieArchetypeLoadMount` template and owned helpers in `src/internal/templates/equid/`. It maps authored box sizes, half-span, pad length, optional left/right masses, material and drawing into the load-mount template, omitting a side exactly when its mass is null and preserving symbolic values and faults for compiler evaluation. Load placement, mass and findings belong to Geometry, Physics and Compiler.

- satisfied: true


# src/templates/animals/AutoMovieArchetypePackLoad.ts#AutoMovieArchetypePackLoad.attach

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`attach` delegates once to `src/internal/templates/animal-mounts/attachPackLoad.ts#attachPackLoad`, which composes `AutoMovieArchetypePart.use`, `AutoMovieArchetypePart.attach`, `AutoMovieArchetypeLocalFrame.turns` and `AutoMovieArchetypeAnimalTack.packLoad`. It passes the authored wearer reference, site id (default `"saddle"`), frame, clearance parts (default `["trunk"]`), outward approach direction (default `[0, 1, 0]`), gap (default `0.002`) and optional location unchanged into the public mount declaration without local solving or clearance checks. Placement and clearance settling belong to Compiler, Geometry and Physics.

- satisfied: true
