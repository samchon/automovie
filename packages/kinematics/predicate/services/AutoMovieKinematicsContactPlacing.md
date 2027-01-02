# src/services/AutoMovieKinematicsContactPlacing.ts#AutoMovieKinematicsContactPlacing.place

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`place` delegates to `placeContacts` (`src/internal/contact-placing/placeContacts.ts`), which chooses resting geometric relation values from declared surfaces, outlines, and chain reach (`AutoMovieKinematicsReach.bound`). It is generic across rigs and actions, uses only Geometry and Interface alongside Kinematics reach and frame helpers, and performs zero gravity, mass, or equilibrium work: `placeContacts` and `IContactSource` (`src/internal/contact-placing/IContactSource.ts`) remove `prepareWeights`, and `wantPlace` (`src/internal/contact-placing/wantPlace.ts`) never reads `staging.staging.gravity`, instead placing directly from the authored carrier and rest frame and reporting a warning finding if `declared.hangs` is set.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Only resting relations and overlapping relations on the same surface are processed; zero mass, gravity, volume, equilibrium, or unrequested collision work executes.
- Direct calculation: Rest values come directly from `placeContact`/`choosePlace` outline, ground, and reach geometry; single open rows take a direct linear fast path without sorting or index allocation.
- Solving: `choosePlace` solves only unmet geometric placement and reach constraints via `nearestPlace` and `leastMissing`, with zero dynamics starts, zero physics fallbacks, and zero weighing.
- Decomposition: Relations are grouped into continued rows (`joinRows`), rested rows settle first, and open rows use an endpoint sweep index only when multiple rows overlap.
- Bounds: Chain reach bounds (`AutoMovieKinematicsReach.bound`), surface outlines, and declared tolerance govern placement; unreachable or conflicting placements report `missed`/`conflict` without relaxing tolerances.
- Simplification: Single open rows bypass endpoint sorting and sweep-index allocation; per-direction rest places and outline readers are cached locally within the call.
- Approximation: Surface outline and reach geometry are evaluated to the declared tolerance; when no place meets all constraints, the nearest feasible place is returned with explicit findings.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`place` keeps all lookup structures (`directionLists`, `lookup`, outline reader, `placements`) local to a single call, reuses `AutoMovieKinematicsReach.bound` and `isSameFrame`, and holds zero module-level or cross-request cache.

- satisfied: true
