# src/services/AutoMovieKinematicsStagingOpening.ts#AutoMovieKinematicsStagingOpening.adopt

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Adapts an earlier `IAutoMovieStagedState` to the admitted rigs of a continuing staging (expanding pruned follower links and renumbering values, rates, frames, velocities, ties, parted links, and opened couplings when two readings pruned different followers of the same rig structure) via `src/internal/staging-opening/adoptState.ts`. Contains no motion-, action-, character-, or rig-specific branches.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Returns `null` immediately for `state === null`, skips bodies that are partial, absent, have identical `rig.digest`, or differ in `sameRigStructure`, and skips `AutoMovieKinematicsTreeSweep.sweep` in `speedsOf` when `known.length === 6 * rig.links.length`.
- Direct calculation: reviewed and applied. Remaps pose buffers by index maps (`matchRigs`, `pickRows`) and sweeps follower link velocities forward once only when needed, with zero pose solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `adopt`.
- Decomposition: reviewed and applied. Processes each body independently and only expands rigs whose pruned digest changed.
- Bounds: reviewed and not applicable. Exact structural renumbering and forward velocity sweep.
- Simplification: reviewed and applied. `src/internal/staging-opening/adoptState.ts` uses a lazy copy-on-write loop over `state.bodies` (zero array allocation when unchanged) and lazily builds `mapped` link and `couplings` `Map`s when `sample.parted`/`sample.opened` are non-empty instead of linear `indexOf`/`findIndex` scans.
- Approximation: reviewed and not applicable. Exact pose/velocity renumbering.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Returns the exact input `state` and unchanged body objects by reference with zero array allocation when digests match, delegates rig matching to `@automovie/geometry`, and uses no global caches or `WeakMap`, requiring zero playback solves.

- satisfied: true

# src/services/AutoMovieKinematicsStagingOpening.ts#AutoMovieKinematicsStagingOpening.declareRigs

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Substitutes declared `timed.rigs` back onto `timed.staging.bodies` when leg-specific tie states replaced rigs during a leg, returning `timed.staging` unchanged when `timed.rigs === undefined` (`src/internal/staging-opening/declareRigs.ts`). Contains no motion-, action-, character-, or rig-specific branches.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Returns `staging` unchanged with zero allocations when `rigs === undefined` or when all `rigs[index]` match `staging.bodies[index].rig`, cloning only changed bodies.
- Direct calculation: reviewed and applied. Single linear plain loop over `staging.bodies` with zero solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run.
- Decomposition: reviewed and applied. Pure structural swap without re-reading the staging.
- Bounds: reviewed and not applicable. Exact reference replacement.
- Simplification: reviewed and applied. Copy-on-write loop in `src/internal/staging-opening/declareRigs.ts` returns `staging` by identity when unchanged and preserves untouched body objects by reference on partial edits.
- Approximation: reviewed and not applicable. Exact reference substitution.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Returns the exact `staging` reference when `rigs === undefined` or all rigs match, and preserves untouched body references on single-body edits, with no global caches or `WeakMap` and zero playback solves.

- satisfied: true

# src/services/AutoMovieKinematicsStagingOpening.ts#AutoMovieKinematicsStagingOpening.goOn

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Lists body IDs present in a prior `IAutoMovieStagedState` (non-partial, `present`) whose rig structure matches the current staging's admitted rig (`sameRigStructure`) so `AutoMovieKinematicsStagingReading.read` treats them as continuing bodies (`src/internal/staging-opening/goingOn.ts`). Contains no motion-, action-, character-, or rig-specific branches.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Returns `{}` immediately when `state` is null or no body qualifies, skipping `absent` and `partial` bodies before reading `rigs[id]`.
- Direct calculation: reviewed and applied. Linear plain loop over `state.bodies` with zero solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run.
- Decomposition: reviewed and applied. Shared helper reused by `readDeclaration` and exported for callers.
- Bounds: reviewed and applied. [Rig comparison](../../src/internal/staging-opening/sameRigStructure.ts) uses [the iterative comparison](../../src/internal/span-recalling/sameInput.ts) in rig mode. The archive orders record fields by name. Equal field counts after omitting source locations and membership of each own enumerable field suffice to match the names, even in another order. Values still compare exactly, including signed zero and the order of arrays, typed arrays, maps and sets. Matching fields at the same index need no extra lookup. Solver inputs retain their ordered comparison.
- Simplification: reviewed and applied. `src/internal/staging-opening/goingOn.ts` replaced `flatMap` wrapper allocations with a plain loop allocating `goesOn` lazily on the first match.
- Approximation: reviewed and not applicable. Exact structural matching.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`readDeclaration` uses this operation on the supplied continuation. A different continuation is read anew. There is no playback preparation or global state.

- satisfied: true

# src/services/AutoMovieKinematicsStagingOpening.ts#AutoMovieKinematicsStagingOpening.read

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Orchestrates admitting every body's rig (filtering replaced environment obstacles and pruning unreferenced follower links via `AutoMovieKinematicsRigAdmission.named`), reading the staging via `passes.readStaging`, and computing statement reads via `passes.findReads`, propagating all findings at declared source locations (`src/internal/staging-opening/readDeclaration.ts`). Contains no motion-, action-, character-, or rig-specific branches.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Computes `named = AutoMovieKinematicsRigAdmission.named(props.staging)` once for all bodies, skips `remainingObstacles` unless `body.rig.target === "environment" && replaced.size > 0`, and skips `passes.findReads` when `staging.value === null`.
- Direct calculation: reviewed and applied. Calls `admitRig`, `readStaging`, and `findReads` directly with zero pose solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `read`.
- Decomposition: reviewed and applied. Delegates rig admission, staging reading, and dependency extraction to injected `passes` so compiler sessions can cache each unit independently.
- Bounds: reviewed and not applicable. Exact declaration compilation.
- Simplification: reviewed and applied. `src/internal/staging-opening/readDeclaration.ts` partitions `findings` into `errors` and `warnings` in one pass and builds injective length-prefixed `placementKey` strings without `JSON.stringify([path, iterations])` or wrapper arrays.
- Approximation: reviewed and not applicable. Exact structural admission and finding attribution.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Prepares `AutoMovieKinematicsRigAdmission.named(props.staging)` once across all bodies, leaves shared environment rigs unmutated, routes sub-steps through injected `passes` for session reuse, and uses no global caches or `WeakMap`, requiring zero playback solves.

- satisfied: true

# src/services/AutoMovieKinematicsStagingOpening.ts#AutoMovieKinematicsStagingOpening.silence

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Returns an `ILegRead` with specified statement indices silenced (`silenceStatements`) and statement reads refreshed via `passes.findReads`, allowing compilation to proceed around unplayable statements (`src/internal/staging-opening/silenceReading.ts`). Contains no motion-, action-, character-, or rig-specific branches.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Returns `{ staging, reads, ...kept }` immediately with zero `silenceStatements` or `findReads` work when `silent.size === 0` and invokes `passes.findReads` exactly once (`reads === 1`) when non-empty.
- Direct calculation: reviewed and applied. Replaces silenced statements with inert placeholders and recomputes reads once via `passes.findReads` with zero solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `silence`.
- Decomposition: reviewed and applied. Routes read recomputation through `passes.findReads` and preserves `demand`.
- Bounds: reviewed and not applicable. Exact statement masking.
- Simplification: reviewed and applied. Short-circuits on `silent.size === 0` and updates only the silenced reading.
- Approximation: reviewed and not applicable. Exact masking.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Preserves `staging` and `reads` references when `silent.size === 0` or no statement index matches (`silenceStatements.ts` copy-on-write), and routes recomputation through `passes.findReads` with canonical sorted unit key `${staging.staging.id}/silent/${muted.join(",")}` (`silenceReading.ts`) with no global caches or `WeakMap`.

- satisfied: true

# src/services/AutoMovieKinematicsStagingOpening.ts#AutoMovieKinematicsStagingOpening.start

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Converts one body's `IAutoMovieStagedState` snapshot (`rig`, `sample`) into a world-frame `IAutoMovieResolvedBody.IStart` (or `null` when the body is `absent`) via `src/internal/staging-opening/startFromState.ts`. Contains no motion-, action-, character-, or rig-specific branches.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Returns `null` immediately when `sample.type !== "present"`.
- Direct calculation: reviewed and applied. Reads root link frame (`frameOfLink(sample.frames, 0)`) and velocity (`velocityOfLink(..., 0)`) directly in constant time with zero solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run.
- Decomposition: reviewed and applied. Reuses `WORLD_FRAME`, `frameOfLink`, and `velocityOfLink`.
- Bounds: reviewed and not applicable. Exact state conversion.
- Simplification: reviewed and applied. Reuses `sample.values` and `sample.rates` directly by reference without copying when present (`started.values === adoptedBot.sample.values`, `started.rates === adoptedBot.sample.rates`), and returns a direct zero velocity object when `sample.velocities` is null instead of allocating `new Float64Array(6)`.
- Approximation: reviewed and not applicable. Exact state transfer.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The conversion uses `WORLD_FRAME` and the supplied `sample.values` and `sample.rates` by reference. It does not prepare a new trajectory or retain state between calls.

- satisfied: true
