# src/services/AutoMovieKinematicsHolderReading.ts#AutoMovieKinematicsHolderReading.read

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`read` delegates to `readHolders` (`src/internal/staged-motion/readHolders.ts`), which builds per-phase relation shares with `relationShares` and resolves each body's holder through `holdBodies`. It is independent of any rig, motion or body name, reads only staging relations and schedule seconds, and computes no gravity, mass, equilibrium or simulation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Work runs for bodies that exist in each phase only; bodies and phases outside their life are skipped, with no excluded physics work.
- Direct calculation: Holder selection is a direct relation-share calculation (`relationShares`, `holdBodies`), not a pose or curve solve.
- Solving: No coordinates, targets or joint limits are solved; no simulator or physics fallback is referenced.
- Decomposition: Each body is resolved per phase and per connected relation list; `readHolders` flattens phase rows in staging/time order.
- Bounds: Stated `lead` and relation connectivity decide the holder; ambiguous or multiple relations fall back to the world without tolerance change.
- Simplification: Relation shares are computed once per phase and shared by all bodies in that phase.
- Approximation: No numeric approximation is made; holder choices are exact set/order decisions.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`read` builds phase share maps once per call and returns flat entries; it keeps no cross-request cache. All subsequent lay/join/write callers reuse this single definition of holder selection rather than recomputing it differently.

- satisfied: true
