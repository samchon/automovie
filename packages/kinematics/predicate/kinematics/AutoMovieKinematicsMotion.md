# src/kinematics/AutoMovieKinematicsMotion.ts#AutoMovieKinematicsMotion.create

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`AutoMovieKinematicsMotion.create` is a general composition point: it binds `AutoMoviePhysicsInspection` from the public `@automovie/physics` root into the compiler motion contract and freezes the supplied `physics` callbacks (`src/kinematics/AutoMovieKinematicsMotion.ts`). It contains no action, rig or body-name branch, and performs no mass, gravity, equilibrium or simulation work; the excluded dynamics remain absent because only inspection and host callback wiring occurs.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Only the object copy and three callback bindings in `AutoMovieKinematicsMotion.create` run; no body, channel or span is touched.
- Direct calculation: All work is direct object assembly around `AutoMoviePhysicsInspection`; no curves or poses are evaluated.
- Solving: No free coordinate, target or joint-limit constraint exists, so no solve, dynamics start or physics fallback occurs.
- Decomposition: The frozen audit and physics objects are independent components; the host `physics` callbacks stay caller-owned.
- Bounds: No numeric bound is computed; existing callback findings and tolerances are passed through untouched.
- Simplification: The implementation already returns the single frozen family object with no intermediate copies.
- Approximation: No interpolation or fitting occurs; callbacks are passed through exactly.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`create` reuses the single `AutoMoviePhysicsInspection` object and binds each supplied callback once; it keeps no global or hidden cache and returns a frozen result from the current inputs. Invalidity follows the caller supplying new `physics` or `continuity` values.

- satisfied: true

# src/kinematics/AutoMovieKinematicsMotion.ts#AutoMovieKinematicsMotion.install

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`install` prepares one immutable motion family by calling `create` (`src/kinematics/AutoMovieKinematicsMotion.ts`) and returns a closure yielding that same family for repeated host use. The behavior is generic across motions and rigs, uses only the public physics root and injected callbacks, and introduces no dynamics calculation or motion-specific branch.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Work is one call to `create` during installation and zero work beyond the closure return on each later call.
- Direct calculation: The installed value is the direct frozen result of `create`; no curves or poses are recomputed.
- Solving: No coordinates, targets or joint limits are solved and no simulation or fallback resides here.
- Decomposition: The family is independent of the staging and can be shared across unrelated motions and rigs.
- Bounds: Tolerances and findings remain those of the supplied inspection and physics callbacks.
- Simplification: Returning the prebuilt family avoids rebuilding the frozen wrapper on every installation lookup.
- Approximation: No approximation is introduced; the exact frozen object is reused.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`install` is an explicit preparation lifetime: it builds the immutable family once and every consumer receives the same frozen object. It holds no mutable result, global cache or lazily prepared per-call state; callers needing a different `physics` or `continuity` call `install` again.

- satisfied: true
