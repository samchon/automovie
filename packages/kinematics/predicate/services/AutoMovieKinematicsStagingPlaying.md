# src/services/AutoMovieKinematicsStagingPlaying.ts#AutoMovieKinematicsStagingPlaying.judge

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`judge` delegates to `judgeAnswer` (`src/internal/staging-playing/judgeAnswer.ts`), mapping a report answer and wish flag to `passed`, `failed`, `unverified`, or `null`. It is a pure rule over outcome types, independent of motions and rigs, with no mass, gravity, equilibrium, or simulation work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: One answer is inspected; no body, span, or physics work.
- Direct calculation: Type dispatch directly returns the audit state.
- Solving: No solve or simulation.
- Decomposition: No decomposition needed.
- Bounds: No numeric tolerance.
- Simplification: Single switch with wish early-return.
- Approximation: Exact categorical mapping.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`judge` is stateless and shared as the only judging rule for reports and findings.

- satisfied: true

# src/services/AutoMovieKinematicsStagingPlaying.ts#AutoMovieKinematicsStagingPlaying.play

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`play` delegates to `compileStagingMotion` (`src/internal/staging-playing/compileStagingMotion.ts`), which admits rigs, reads pure-kinematic staging declarations, and compiles motion through `playLegs`/`playLeg`/`playSteps`. Every excluded dynamics path has been removed from this compilation pipeline: `compileStagingMotion` removes `bindWeights`, `admitRig` removes `checkRigMass`/`measureLoose`, `resolveFrame`/`plainNumber`/`readBody` reject `mass` frames, gravity-derived `pendulum` numbers, and `simulates`, `playSteps` removes `playRuns` and `strikesAt`, `moveRound` (`src/internal/leg-solving/moveRound.ts`) performs zero mass movement or outside-force solving, `tellReplaced` (`src/internal/leg-solving/tellReplaced.ts`) performs zero mass/inertia parting checks, `writeMovement` omits `eventsOfImpacts`, and `findTouches`/`layTouches` perform zero automatic contact insertion.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Demand tracing (`resolveDemand`/`traceMotionDemand`) restricts compilation to requested outputs and required statements, pure keyed and `phasePose` paths lower directly, and zero gravity, mass, volume, equilibrium, loose-simulation, or impact work executes on any path.
- Direct calculation: Authored curves, phase-pose recipes (`fitPhasePose`), paths (`layWay`/`playWay`), and relative-frame attachments are compiled directly and written as playback-ready cubic curves.
- Solving: Only unmet geometric targets and joint limits invoke `PoseSolve` (`stateProblem`/`readState` without mass or support rows), with zero dynamics starts, zero physics fallbacks, and zero weighing.
- Decomposition: Legs and steps split by decisions and geometric dependencies (`playLegs`, `playSteps`, `prepareOrder`, `orderStretches`) so unrelated bodies compile independently.
- Bounds: Time setting (`setTimes` without `strikesAt`) and pose solves respect declared tolerances and round budgets, reporting conflicts or exhausted budgets explicitly without relaxing tolerances.
- Simplification: `purePhasePose` and keyed branches bypass iterative checks where complete; demand pruning skips unread bodies; explicit `before` input reuses unchanged legs and looks.
- Approximation: Cubic curve, path, and IK fits are bounded by declared tolerances and report `undecided` when unproved.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`play` compiles and writes all playback curves once before playback so prepared `MotionPlaying` readers evaluate forward, reverse, and arbitrary seeks without rebuilding or solving. Incremental reuse comes solely from explicit caller-passed `before`/`asked` matched by `sameInput` with zero module-level cache, and edited or reverted declarations agree identically with a fresh compilation.

- satisfied: true

# src/services/AutoMovieKinematicsStagingPlaying.ts#AutoMovieKinematicsStagingPlaying.report

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`report` delegates to `reportPlayed` (`src/internal/staging-playing/reportPlayed.ts`), which materializes `AutoMovieKinematicsStagingReporting.report` from a played staging. `reportPlayed.ts` removes `bindWeights`, passes `masses: []`, and omits `simulated` loose-run reporting, while `reportStaging` and `loadLimits` perform zero mass-support, bearing-load, or volume calculations.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Reporting is deferred until requested, `staging.report` gates expensive sections, and zero mass, support, load, volume, or loose-simulation reporting work runs.
- Direct calculation: Statement answers, limits, requested clearance pairs, comfort, and corrections are measured directly from the compiled motion curves and geometry.
- Solving: No pose solve, zero dynamics starts, zero physics fallbacks, and zero weighing.
- Decomposition: Separates statement answers, geometric limits, clearance pairs, comfort, corrections, and removals per requested report part.
- Bounds: Preserves exact measured tolerances and reports untested or undecided intervals explicitly without relaxing tolerances.
- Simplification: Writes laid motion (`writeLaid`) only when needed by corrections, fades, or stated rates; forwards content-keyed `previousCorrections` and `ranges` for unchanged cubics.
- Approximation: Evaluates compiled curves directly against declared tolerances and reports unproved intervals explicitly.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`report` is stateless across requests and retains no module-level cache; incremental reuse (`previousCorrections`, `ranges`) is strictly content-keyed on exact curve coefficients and knots inside `reportStaging`/`compareCoordinate`/`reportCorrections`, agreeing identically with a fresh report.

- satisfied: true

# src/services/AutoMovieKinematicsStagingPlaying.ts#AutoMovieKinematicsStagingPlaying.tellRounds

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`tellRounds` delegates to `tellRound` (`src/internal/staging-playing/tellRound.ts`), formatting a round-limit finding with work, bodies, interval, remaining value, and witness. It is a generic reporting utility with no mass, gravity, equilibrium, or simulation calculation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Only the supplied round record is formatted; no body, span, or physics work.
- Direct calculation: Fields are copied directly into a finding and witness; attempt counts are summarized as text.
- Solving: No solve or simulation.
- Decomposition: One finding and record per call.
- Bounds: Reports the supplied remaining value, unit, and stop state without changing it.
- Simplification: Witness is built directly with a deterministic task key; no extra readings.
- Approximation: Exact record formatting.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`tellRounds` is stateless and reuses the shared `AutoMovieKinematicsFindingPlacing.write` constructor.

- satisfied: true
