# src/services/AutoMovieKinematicsContactReading.ts#AutoMovieKinematicsContactReading.IProps.weigh

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IProps.weigh` is retained solely as a compatibility property on the public input contract; both `readMassContacts` (`src/internal/mass-movement/readMassContacts.ts`) and `prepareContactReader` (`src/internal/mass-movement/prepareContactReader.ts`) ignore it completely and never invoke it, performing zero mass, force, friction, or equilibrium work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Zero calls are made to `weigh`, resulting in zero excluded mass or weighing work.
- Direct calculation: Not invoked by any production Kinematics path.
- Solving: Zero solves, zero dynamics starts, zero physics fallbacks, and zero weighing.
- Decomposition: No per-rig or per-phase dispatch occurs.
- Bounds: Unused compatibility field; no tolerance applied.
- Simplification: Short-circuited completely by `readMassContacts`.
- Approximation: No approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`weigh` is never called or retained in any cache by `readMassContacts` or `prepareContactReader`, keeping Kinematics stateless and free of mass-provider reuse.

- satisfied: true

# src/services/AutoMovieKinematicsContactReading.ts#AutoMovieKinematicsContactReading.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepare` returns `prepareContactReader` (`src/internal/mass-movement/prepareContactReader.ts`), which returns a stateless function delegating directly to `readMassContacts` (`src/internal/mass-movement/readMassContacts.ts`). Both reject excluded mass-contact bearing, friction-cone, and axle-force calculations with an `uncalculated` finding and an empty contact list without calling `preparePhaseContacts` or `props.weigh`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Performs O(1) rejection with zero mass, gravity, friction, axle-force, equilibrium, or contact-bearing work.
- Direct calculation: Returns `{ success: false, value: [], errors: [stagedFinding(...)] }` directly.
- Solving: Zero solves, zero dynamics starts, zero physics fallbacks, and zero weighing.
- Decomposition: Single direct refusal per call with no phase-reader allocation.
- Bounds: Explicit `uncalculated` finding without relaxing tolerances.
- Simplification: Eliminates lazy `preparePhaseContacts` construction and contact-bearing sweeps.
- Approximation: No approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`prepare` retains no closure cache or phase-reader state (`prepareContactReader.ts` stores no mutable reader), returning a stateless refusal closure that behaves identically across repeated calls.

- satisfied: true

# src/services/AutoMovieKinematicsContactReading.ts#AutoMovieKinematicsContactReading.read

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`read` delegates to `readMassContacts` (`src/internal/mass-movement/readMassContacts.ts`), which explicitly rejects excluded mass-contact bearing, friction-cone, and axle-force calculations with an `uncalculated` finding and an empty contact array while performing zero mass, gravity, or equilibrium work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Performs O(1) rejection with zero mass, gravity, volume, friction, axle-force, or equilibrium work.
- Direct calculation: Returns `{ success: false, value: [], errors: [stagedFinding(...)] }` directly.
- Solving: Zero solves, zero dynamics starts, zero physics fallbacks, and zero weighing.
- Decomposition: Single direct refusal with no relation or body iteration.
- Bounds: Explicit `uncalculated` finding without altering tolerances.
- Simplification: Avoids `prepareContactInputs` and `preparePhaseContacts` entirely.
- Approximation: No approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`read` is completely stateless per call, retains no cache, and returns deterministic refusal results.

- satisfied: true
