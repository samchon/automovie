# src/services/AutoMovieKinematicsBaseChecking.ts#AutoMovieKinematicsBaseChecking.check

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`check` delegates to `checkMovement` (`src/internal/least-work/checkMovement.ts`), which evaluates geometric requirements, joint limits, holds, and requested clearances through `findRequirements`, `readClearances`, `keepAnswers`, `prepareWantedPlaces`, and `chooseSpans`. It is generic over actions, bodies, and rigs, uses Geometry, Interface, and explicit Physics clearance only when requested, and performs zero mass, gravity, equilibrium, or dynamics simulation: `checkMovement` sets `supports = []`, `prepareCheck` (`src/internal/least-work/prepareCheck.ts`) constructs no `prepareWeights`, `prepareTieGround` (`src/internal/stated-ties/prepareTieGround.ts`) disables mass-frame detection (`hasMassFrames = false`), and `chooseSpans` (`src/internal/least-work/chooseSpans.ts`) ignores `props.masses` and treats any support limit miss as unmendable.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: `checkMovement` performs zero work for skipped life spans, debits only looked requirements, and executes zero mass, gravity, volume, equilibrium, or unrequested collision calculations.
- Direct calculation: Cubic ranges, keyed places, holds, and contact or range requirements are evaluated directly from the supplied pieces and curves; `findRequirements` reuses `prepareJoints` and interval tables.
- Solving: No free coordinate is solved; `checkMovement` finds geometric violations and proposes correction spans with zero dynamics starts, zero physics fallbacks, and zero weighing.
- Decomposition: Requirements are independent per body and statement, grouped by `findRequirements` and coupled into spans solely by geometric dependencies in `chooseSpans`; unchanged answers are carried by `keepAnswers`.
- Bounds: Cubic ranges are exact over each piece, and open sampled intervals bisect in `searchFaults` only to the declared time tolerance; unproved gaps are reported as `untested` without widening tolerances.
- Simplification: `checkMovement` reuses one `prepareCheck` and one draft motion per look, and `findRequirements` caches table-border isolation by leader, rows, width, and seconds.
- Approximation: Polynomial pieces are read exactly; sampled non-polynomial quantities are bounded or reported open, stopping at the declared time tolerance.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`check` is stateless across requests and retains no module-level cache. Explicit per-stage `prepare` output, prior `last`/`beside` geometric answers, and per-call border caches (`findRequirements.ts`, `keepAnswers.ts`) are invalidated by staging, reads, and curve identity and agree identically with a fresh check.

- satisfied: true

# src/services/AutoMovieKinematicsBaseChecking.ts#AutoMovieKinematicsBaseChecking.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepare` delegates to `prepareCheck` (`src/internal/least-work/prepareCheck.ts`), which precomputes rig requirements, jump reasons, statement intervals, holders, and geometric tie grounds for reuse across checks of one staging. It is generic over rigs and actions, imports no `prepareWeights` or `AutoMoviePhysicsMassAssuming`, defaults `weigh` to a zero-work placeholder returning `{ masses: [], findings: [] }`, and sets `hasMassFrames = false` in `prepareTieGround` (`src/internal/stated-ties/prepareTieGround.ts`), executing zero mass, gravity, or equilibrium work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Rig and statement requirements are built once per call and only for existing bodies and intervals, with zero mass, gravity, volume, equilibrium, or unrequested collision work.
- Direct calculation: Joint limits, jump reasons, ball/coupling requirements, and interval tables are assembled directly from staging and reads without solving targets.
- Solving: No coordinates are solved, with zero dynamics starts, zero physics fallbacks, and zero weighing.
- Decomposition: Per-body rig requirements and per-statement intervals are separated and lazily completed through getters (`parts`, `graph`, `holders`, `distances`).
- Bounds: Time windows and phase allowances come directly from `schedule` and `staging.staging.tolerance.time` without relaxing tolerances.
- Simplification: `sameStage` reuses unchanged prior static entries when `isSameStage(prior.staging, staging)` and `prior.reads === reads`, and lazy getters skip unused preparation.
- Approximation: No numeric approximation is introduced; polynomial requirements are read directly by `checkMovement`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`prepare` is an explicit caller-owned preparation builder with zero module-level cache. Prior preparation is reused solely when `isSameStage(prior.staging, staging)` and `prior.reads === reads` hold, and otherwise rebuilt cleanly with zero mass-assumption coupling.

- satisfied: true
