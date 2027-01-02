# src/services/AutoMovieKinematicsStepPlaying.ts#AutoMovieKinematicsStepPlaying.finish

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`finish` delegates to `finishMovement` (`src/internal/leg-solving/finishMovement.ts`), cutting movement layers at a second without changing values. It is a generic curve-cutting utility with no mass, gravity, equilibrium, or simulation work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Only the specified bodies' layers are cut; other bodies keep whole pieces, and no excluded work runs.
- Direct calculation: Curves are cut directly by `cutPieces`/`cutCurve`; no value is re-evaluated beyond cut-side reads.
- Solving: No solve or simulation.
- Decomposition: Movement layers are cut independently by `finishMovement`.
- Bounds: Cut times are exact requested seconds and seam pieces preserve values; no tolerance.
- Simplification: Finished pieces reuse cut pieces and unchanged layers are kept by identity.
- Approximation: Exact polynomial cutting.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`finish` is stateless per call; it returns cut layers without retaining state.

- satisfied: true

# src/services/AutoMovieKinematicsStepPlaying.ts#AutoMovieKinematicsStepPlaying.move

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`move` delegates to `playMovement` (`src/internal/leg-solving/playMovement.ts`), composing joints, roots, additions, rolling, locks, and ranges into played cubic pieces across arbitrary rigs and actions. Excluded mass and loose-simulation run integration has been removed from `playMovement.ts`: `moved` and `free` are always `EMPTY_PIECES` (ignoring `movement.runs`) and `keepHolders` receives `[]` instead of `movement.masses`, so `move` composes purely kinematic curves and attachments with zero gravity, mass, equilibrium, or loose-simulation work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Composes only kinematic layers with changed-body caching (`made`) and performs zero mass-holder or loose-run simulation integration.
- Direct calculation: Joints, roots, additions, locks, and rolling curves are composed directly by `layByBody`, `layAdded`, `carryRoots`, `keepHolders`, and `layRolling` without simulation.
- Solving: No pose solve or dynamics simulation starts; zero physics fallbacks and zero weighing.
- Decomposition: Bodies are grouped by changed inputs (`layByBody`), and stages compose joints, roots, holders, locks, and rolling in dependency order.
- Bounds: Pieces and findings pass through without relaxing tolerances; `listOpenFits` reports unproved stops explicitly.
- Simplification: Per-movement `made` caches each stage by input identity so unchanged bodies retain their curves untouched.
- Approximation: Curve composition preserves supplied cubic pieces and only cuts or joins them; no new fitting.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`move` uses explicit caller-passed `movement.made` caches validated by `isSameList` against staging, schedule, reads, demand, opened locks, ways, holders, and begin, with zero module-level cache and exact agreement with a fresh composition.

- satisfied: true

# src/services/AutoMovieKinematicsStepPlaying.ts#AutoMovieKinematicsStepPlaying.play

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`play` delegates to `playSteps` (`src/internal/leg-solving/playSteps.ts`), compiling one leg step by step into played curves, bases, paths, targets, attachments, and requested clearances across arbitrary rigs and actions. Every excluded dynamics path has been removed: `playSteps.ts` removes `playRuns` and `strikesAt`, `moveRound` (`src/internal/leg-solving/moveRound.ts`) returns the kinematically laid movement with zero mass movement or outside-force solving, `tellReplaced` (`src/internal/leg-solving/tellReplaced.ts`) performs zero mass/inertia parting checks, `boundApproaches` (`src/internal/schedule-setting/boundApproaches.ts`) removes gravity-flight indexing, and `checkMovement` sets `supports = []`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Demand and `neededSteps` skip unneeded steps, pure keyed and `phasePose` paths lower directly, and zero gravity, mass, volume, equilibrium, loose-simulation, or strike-impact work executes on any step.
- Direct calculation: Authored bases, phase-pose recipes, paths, and relative-frame attachments are laid directly and joined by cubics; target poses use `leadTargets`/`settleStep`/`PoseSolve` within declared limits.
- Solving: Only unmet geometric targets, joint limits, and requested clearances invoke `PoseSolve` (`stateProblem`/`readState` with zero mass/support rows), with zero dynamics starts, zero physics fallbacks, and zero weighing.
- Decomposition: Legs and steps split by `orderStretches` and `neededSteps` so independent bodies compile separately without mass or loose coupling.
- Bounds: Round limits, time tolerances, and pose tolerances bound work strictly without relaxing tolerances; conflicts and exhausted budgets are reported explicitly.
- Simplification: `purePhasePose` and keyed shortcuts bypass unnecessary initial `playMovement` compositions, `baseSteps` scans, and checks; `looks` and `independent` reuse unchanged step results; demand filters unread bodies.
- Approximation: Curve and pose fits are tolerance-bounded and report `undecided` when unproved.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`play` prepares all step curves once before playback and accepts explicit `before`/`beside` looks validated by input identity with zero module-level cache; unaffected steps reuse cleanly across edits and undo while matching a fresh compilation.

- satisfied: true

# src/services/AutoMovieKinematicsStepPlaying.ts#AutoMovieKinematicsStepPlaying.tell

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`tell` delegates to `tellWork` (`src/internal/leg-solving/tellWork.ts`), invoking an explicitly supplied progress host before and after a named part; absent host defaults to an empty object. It has no action or rig logic and no mass, gravity, equilibrium, or simulation calculation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: One callback bracket around the supplied work function; no body, span, or physics work.
- Direct calculation: Calls the host hooks around `work()` directly.
- Solving: No solve or simulation itself.
- Decomposition: One named part and address per call.
- Bounds: No numeric bound or tolerance.
- Simplification: Default `{}` host avoids allocating ambient state when no listener exists.
- Approximation: Exact callback pass-through; work value returned unchanged.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`tell` is stateless and uses only the host argument passed by the caller; no global listener or cache is accessed.

- satisfied: true

# src/services/AutoMovieKinematicsStepPlaying.ts#AutoMovieKinematicsStepPlaying.untested

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`untested` delegates to `untestedReport` (`src/internal/leg-solving/untestedReport.ts`), building a report saying every statement was not looked at. It is a generic report fallback with no mass, gravity, equilibrium, or simulation work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: One report structure is built over staging statements and motion without curve evaluation or physics work.
- Direct calculation: Statement entries are mapped directly to untested answers.
- Solving: No solve or simulation.
- Decomposition: One entry per statement in staging order.
- Bounds: Reports untested state with no numeric values changed.
- Simplification: Builds only the minimal report fields needed by callers.
- Approximation: Exact categorical report, no numeric approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`untested` is stateless and retains no cache; callers reuse the output as a fallback report.

- satisfied: true

# src/services/AutoMovieKinematicsStepPlaying.ts#AutoMovieKinematicsStepPlaying.ways

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`ways` delegates to `wantedWays` (`src/internal/way-playing/wantedWays.ts`), reading declared way frames from movement pieces. It is a generic geometric way reader with no mass, gravity, equilibrium, or simulation calculation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Only declared path statements that lead a frame are read; rate-only coordinate ways are excluded, and no physics work runs.
- Direct calculation: Way frame transforms are read directly from the movement pieces at path seconds.
- Solving: No solve or simulation.
- Decomposition: Each path statement and frame is read independently and converted to `IWanted`.
- Bounds: Missing or untested way places are reported as findings according to `wantedWays`; no tolerance is changed.
- Simplification: Reuses movement pieces and indices instead of re-laying paths.
- Approximation: Exact piece evaluation at declared path times; no fitting.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`ways` is stateless per call and reuses the supplied movement pieces without retaining caches.

- satisfied: true
