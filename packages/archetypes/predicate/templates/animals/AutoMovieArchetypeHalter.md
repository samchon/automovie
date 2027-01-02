# src/templates/animals/AutoMovieArchetypeHalter.ts#AutoMovieArchetypeHalter.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/equid/animal-parts/declareHalterPart.ts#declareHalterPart`, which composes `@automovie/interface`, public primitives and owned helpers in `src/internal/templates/equid/`. Head length and radius, strap sizes, `noseband` share, buckle/open angle, mass, material, color and drawing inputs become strap blocks, rolled loops, buckle hardware, hinge, site and symmetry declarations expressed through interface frames and expressions; no placement, fit, clearance or mass is solved locally. Geometry, Kinematics and Compiler evaluate the loops, open hinge, head clearance, mass and findings.

- satisfied: true


# src/templates/animals/AutoMovieArchetypeHalter.ts#AutoMovieArchetypeHalter.attach

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`attach` delegates once to `src/internal/templates/animal-mounts/attachHalter.ts#attachHalter`, which composes `AutoMovieArchetypePart.use`, `AutoMovieArchetypePart.attach`, `AutoMovieArchetypeLocalFrame.turns` and `AutoMovieArchetypeAnimalTack.halter`. It passes the authored wearer reference, site id (default `"headgear"`), frame, clearance parts (default `["head"]`), outward approach direction (default `[0, 0, -1]`), gap (default `0.002`) and optional location unchanged into the public mount declaration without local solving or clearance checks. Placement and clearance settling belong to Compiler, Geometry and Physics.

- satisfied: true
