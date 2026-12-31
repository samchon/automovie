# src/physics/dynamics/AutoMovieGeometryGravity.ts#AutoMovieGeometryGravity.down

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`down` gives standard gravity as a vector along the canonical -Y. `packages/physics/src/internal/garment-wear/wearGarment.ts` takes it for the cloth when its caller states no gravity of its own. The vector names no body or place, and any law that needs a downward acceleration can read it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Three numbers are written into one record.
- Shape construction: Reviewed and inapplicable. No shape takes part.
- Spatial queries: Reviewed and inapplicable. Nothing is searched.
- Coupling: Reviewed and inapplicable. There are no unknowns.
- Numerical decisions: Reviewed and inapplicable. The sign is written, not decided.
- Approximation: Reviewed and inapplicable. 9.80665 m/s² is exact by the definition of 1901, and binary64 holds its nearest value. A caller that needs the gravity of another place supplies its own, as `wearGarment.ts` allows.

`src/physics/dynamics/AutoMovieGeometryGravity.test.ts#publishes CGPM standard gravity along canonical -Y as detached vectors` states the number, the axis and the sign. It has not run on these sources.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each call returns a new vector, so a caller that edits one cannot change the next. Nothing is prepared, kept or invalidated. The number itself has one definition in `src/internal/physical-gravity/STANDARD_GRAVITY.ts`.

- satisfied: true
