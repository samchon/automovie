# src/services/AutoMovieKinematicsStagingOpening.ts#AutoMovieKinematicsStagingOpening.adopt

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`adopt` delegates to `adoptState` (`src/internal/staging-opening/adoptState.ts`), renumbering earlier body states onto matching extended or trimmed rigs via Geometry rig-pose following and `TreeSweep.sweep` with velocities only (no mass want). It is generic over rigs and states, preserves rig structure, and computes no gravity, mass, equilibrium, or simulation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: A null state returns immediately; bodies whose rig structure matches are renumbered; unchanged bodies pass through by reference.
- Direct calculation: Values, frames, and velocities are remapped directly by `prepareWholeRig`/`pickRows` and `sweep` for omitted followers.
- Solving: No coordinate or target is solved; missing velocities are forward-swept from known link velocities.
- Decomposition: Each body is adopted independently; `matchRigs` maps links and coordinates by name.
- Bounds: Only equal structure is adopted; mismatched bodies keep original state, and no tolerance is changed.
- Simplification: `sameRigStructure` avoids renumbering identical rigs; `pickRows` reuses arrays instead of looping per field.
- Approximation: Exact structural and velocity mapping; no motion interpolation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`adopt` is stateless per call and reuses the caller's state and rig objects where unchanged; it keeps no cache and its structural comparison ensures edited rigs are not blindly reused.

- satisfied: true

# src/services/AutoMovieKinematicsStagingOpening.ts#AutoMovieKinematicsStagingOpening.goOn

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`goOn` delegates to `goingOn` (`src/internal/staging-opening/goingOn.ts`), naming non-partial present bodies whose rig structure matches the new admitted rigs. It is a generic structure-matching utility with no mass, gravity, equilibrium, or simulation work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: One scan of state bodies; absent or null states return no field; no excluded work.
- Direct calculation: Matches body id and `sameRigStructure` directly.
- Solving: No solve or simulation.
- Decomposition: Each state body is checked independently.
- Bounds: Only structural equality determines continuation; no tolerance.
- Simplification: Returns a minimal `goesOn` field or empty object; no state copy.
- Approximation: Exact structural matching.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`goOn` is stateless and its result is supplied directly to `readStaging` as explicit input.

- satisfied: true

# src/services/AutoMovieKinematicsStagingOpening.ts#AutoMovieKinematicsStagingOpening.read

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`read` delegates to `readDeclaration` (`src/internal/staging-opening/readDeclaration.ts`), which admits rigs through `passes.admitRig` (`admitRig.ts`) and reads statements through `passes.readStaging` (`readStaging.ts`) and `passes.findReads` (`findReads.ts`). It is generic across rigs and actions and performs zero mass, gravity, inertia, equilibrium, or loose-simulation work: `readDeclaration.ts` removes replacement-mass enforcement (`world?.releases` mass map removed), `admitRig` removes `checkRigMass`/`measureLoose` and sets `mass: null`, and `resolveFrame`/`plainNumber`/`readBody` reject `mass` frames, gravity-derived `pendulum` numbers, and `simulates` declarations.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Work follows bodies and statements once per read with declaration faults localized per source, and zero mass, gravity, volume, inertia, equilibrium, or loose-simulation work runs.
- Direct calculation: Rigs are admitted and statements indexed directly by `admitRig`, `readStaging`, and `findReads`; findings are mapped back to declaration segments.
- Solving: No motion coordinate is solved, with zero dynamics starts, zero physics fallbacks, and zero weighing.
- Decomposition: Each body rig and statement is validated independently, and findings merge in declaration order.
- Bounds: Invalid declarations are mended or omitted with localized findings without altering motion tolerances.
- Simplification: `readDeclaration` resolves environment rigs once for replacement lookups, reuses `named` only when needed, and skips re-admitting prepared rigs where possible.
- Approximation: Exact structural reading and deterministic mending; no numeric approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`read` is completely stateless per call, retains no module-level cache, and builds fresh admitted rigs, resolved staging, and pure-kinematic reads that agree identically across repeated calls.

- satisfied: true

# src/services/AutoMovieKinematicsStagingOpening.ts#AutoMovieKinematicsStagingOpening.start

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`start` delegates to `startFromState` (`src/internal/staging-opening/startFromState.ts`), converting a present body sample into a world start pose, values, rates, and velocity. It is a generic state adapter with no mass, gravity, equilibrium, or simulation work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: One body state is converted; absent samples return null immediately, and no excluded work runs.
- Direct calculation: Root, values, rates, and velocity are taken directly from the sample via `frameOfLink`/`velocityOfLink`.
- Solving: No solve or simulation.
- Decomposition: One body and root conversion per call.
- Bounds: Missing rates default to zero arrays; no tolerance is evaluated.
- Simplification: Direct object mapping without copying unused state.
- Approximation: Exact state copy, no interpolation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`start` is stateless and returns a fresh start object; it retains no state or cache.

- satisfied: true

# src/services/AutoMovieKinematicsStagingOpening.ts#AutoMovieKinematicsStagingOpening.declareRigs

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`declareRigs` delegates to `declareRigsModule.declareRigs` (`src/internal/staging-opening/declareRigs.ts`), restoring declared rigs on a timed staging without recomputing joints or values. It is a generic staging view with no mass, gravity, equilibrium, or simulation calculation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Returns the same staging when no rigs are supplied or unchanged; otherwise replaces only changed body rig references.
- Direct calculation: Body rig references are copied directly; no curves or poses are evaluated.
- Solving: No solve or simulation.
- Decomposition: Changes are checked per body in order.
- Bounds: Only identity differences trigger a copy; no tolerance.
- Simplification: Returns original object when unchanged; copies body list only on first difference.
- Approximation: Exact reference swap.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`declareRigs` is stateless and shares unchanged body and staging objects; no cache is retained.

- satisfied: true

# src/services/AutoMovieKinematicsStagingOpening.ts#AutoMovieKinematicsStagingOpening.silence

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`silence` delegates to `silenceReading` (`src/internal/staging-opening/silenceReading.ts`), which removes selected statements via `silenceStatements` and recomputes reads through pure-kinematic `passes.findReads` (`src/internal/staging-reading/findReads.ts`). Because `addFrameEnds` (`src/internal/staging-reading/addFrameEnds.ts`) and `addMeasures` (`src/internal/staging-reading/addMeasures.ts`) omit `addMassEnds`, `masses`, and `loose` tracking, silencing operates solely on pure-kinematic read dependencies across all rigs and actions with zero mass, gravity, equilibrium, or simulation work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Returns immediately when `silent` is empty or removes no statement; otherwise rebuilds only pure-kinematic reads with zero excluded physics tracking.
- Direct calculation: Statement removal (`silenceStatements`) and read reconstruction (`findReads`) are direct structural passes.
- Solving: No coordinate or target solve, with zero dynamics starts, zero physics fallbacks, and zero weighing.
- Decomposition: Removes affected statements cleanly and recomputes reads only for the updated staging.
- Bounds: Exact structural filtering; no tolerance altered.
- Simplification: No-change inputs reuse the original reading without recomputation.
- Approximation: Exact structural removal; no numeric approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`silence` is stateless per call, returns the input references unchanged when nothing is silenced, and rebuilds a fresh reading when changed with zero global cache.

- satisfied: true
