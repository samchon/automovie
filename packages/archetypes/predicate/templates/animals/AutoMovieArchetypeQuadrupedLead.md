# src/templates/animals/AutoMovieArchetypeQuadrupedLead.ts#AutoMovieArchetypeQuadrupedLead.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeQuadrupedLead.part` delegates once to `src/internal/templates/fauna/animal-parts/declareQuadrupedLeadPart.ts#declareQuadrupedLeadPart`. It composes `AutoMovieArchetypeTurned.solid` for the neck collar ring (with `TACK_DRESSES.worn` drawing and allocated mass share), `leadRing` port/site on the chosen `side` (`"left"` / `"right"`), swivel, and lead cord via `AutoMovieArchetypePart`, using only symbolic `scaled` and `sum` expressions. Imports stay within `@automovie/interface`, public primitives, and `src/internal/templates/fauna/`. Authored dimensions, side, mass, and material pass unchanged; geometry, placement, fit, mass, motion, drape, and clearance belong to the compiler and geometry/physics engines.

- satisfied: true


# src/templates/animals/AutoMovieArchetypeQuadrupedLead.ts#AutoMovieArchetypeQuadrupedLead.attach

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`attach` delegates once to `src/internal/templates/animal-mounts/attachQuadrupedLead.ts#attachQuadrupedLead`, which composes `AutoMovieArchetypePart.use`, `AutoMovieArchetypePart.attach`, `AutoMovieArchetypeLocalFrame.turns` and `AutoMovieArchetypeAnimalTack.lead`. It passes the authored wearer reference, site id (default `"poll"`), frame, clearance parts (default `["neck"]`), outward approach direction (default `[0, 0, -1]`), gap (default `0.002`) and optional location unchanged into the public mount declaration without local solving or clearance checks. Placement and clearance settling belong to Compiler, Geometry and Physics.

- satisfied: true
