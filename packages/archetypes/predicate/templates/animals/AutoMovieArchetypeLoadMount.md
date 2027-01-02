# src/templates/animals/AutoMovieArchetypeLoadMount.ts#AutoMovieArchetypeLoadMount.loadBox

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`loadBox` delegates once to `src/internal/templates/equid/part-templates/declareLoadBoxPart.ts#declareLoadBoxPart`, which composes `@automovie/interface`, public `AutoMovieArchetypePart`, public `AutoMovieArchetypeLocalFrame`-based helpers in its owned `src/internal/templates/equid/` directory. Authored length, height, thickness, mass or weight rule, material, color, fit and drawing pass unchanged into one box leaf with base/outer ports and rest/grip sites; half-thickness is a symbolic `scaled` expression, not an evaluated value. Geometry and Compiler evaluate the box, weight, fit and findings.

- satisfied: true

# src/templates/animals/AutoMovieArchetypeLoadMount.ts#AutoMovieArchetypeLoadMount.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/equid/part-templates/declareLoadMountPart.ts#declareLoadMountPart`, which composes `@automovie/interface`, public primitives, public templates and owned helpers in `src/internal/templates/equid/`. It builds a pad frame with base, leftMount and rightMount ports, fixed joins to any supplied load parts and forwarded sites; fit, mass, load weights and geometry are left to the Compiler, Geometry and Physics owners without local solving or repairs.

- satisfied: true


# src/templates/animals/AutoMovieArchetypeLoadMount.ts#AutoMovieArchetypeLoadMount.attach

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`attach` delegates once to `src/internal/templates/animal-mounts/attachLoadMount.ts#attachLoadMount`, which composes `AutoMovieArchetypePart.use`, `AutoMovieArchetypePart.attach`, `AutoMovieArchetypeLocalFrame.turns` and `AutoMovieArchetypeLoadCarrier.part`. It passes the authored wearer reference, site id (default `"saddle"`), frame, clearance parts (default `["trunk"]`), outward approach direction (default `[0, 1, 0]`), gap (default `0.002`) and optional location unchanged into the public mount declaration without local solving or clearance checks. Placement and clearance settling belong to Compiler, Geometry and Physics.

- satisfied: true
