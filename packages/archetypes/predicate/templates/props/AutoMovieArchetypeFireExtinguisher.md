# src/templates/props/AutoMovieArchetypeFireExtinguisher.ts#AutoMovieArchetypeFireExtinguisher.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeFireExtinguisher.part` delegates directly to `declareFireExtinguisherPart` in `src/internal/templates/fire-extinguisher/hand-prop-parts/declareFireExtinguisherPart.ts`. All private helpers live exclusively under `src/internal/templates/fire-extinguisher/`, composing `@automovie/interface` and public `AutoMovieArchetypePart` and `AutoMovieArchetypeSketch`.

`declareFireExtinguisherPart` selects `FIRE_EXTINGUISHER_MODELS[params.kind ?? "lb5"]` via `ownSizes` (dropping reference mass when sizes or `head` change), merges `FIRE_EXTINGUISHER_HEAD` and `FIRE_EXTINGUISHER_COLORS`, and declares the filled steel `cylinder` (`kgPerM3: FILLED`, with local draw `fireExtinguisher` enforcing positive diameter and cylinder height below the head), `valve`, `handle`, hinged `lever`, `web`, left/right `cheek` boxes, sliding `pin`, torus `pinRing`, and plastic `horn`, dressed via `dressPieces`/`FIRE_EXTINGUISHER_DRESS`. Joints expose hinge `lever` (`[0, 90]` with stop against the handle plane) and slide `pin` (`[0, pinPull]`). Coupling `leverLock` is a `latch` locking `lever` until `pin` leaves `[pinReach + webWidth/2, pinPull]`. Sites expose `grip`, `leverTip`, `ring`, and `nozzle`.

The Model Compiler and geometry/physics engines evaluate solids, latch coupling, hinge stop geometry, mass allocation, and constraint findings; no local solving, tolerances, hidden repairs, or stores occur.

- satisfied: true
