# src/services/AutoMovieKinematicsMomentTimes.ts#AutoMovieKinematicsMomentTimes.order

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`order` delegates to `orderTied` (`src/internal/moment-times/orderTied.ts`), ordering listed moments by exact offsets/stated seconds through `orderTied.prepare`. It is a generic time-order utility over moments/durations with no mass, gravity, equilibrium or simulation work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: With fewer than two listed moments it returns immediately; otherwise only exact duration edges and stated seconds are processed.
- Direct calculation: Tied sets are built directly by union-find parent edges with additive seconds (`trace`), then listed ties are sorted.
- Solving: No coordinate or target solve; only exact tie grouping/sorting.
- Decomposition: Disjoint tied sets are independent parent trees; untied moments keep list order.
- Bounds: Exact offsets and stated seconds are summed; ties preserve listed order for equal seconds.
- Simplification: Tree-path caching (`placesByMoment`) and one pass over durations avoid repeated offsets.
- Approximation: No numeric approximation; exact addition order is preserved.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`order` calls `orderTied.prepare` and the returned ordering view once; it keeps no persistent state. The preparation variant is reused by callers for several tracks within one reading.

- satisfied: true

# src/services/AutoMovieKinematicsMomentTimes.ts#AutoMovieKinematicsMomentTimes.solve

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`solve` delegates to `solveMoments` (`src/internal/moment-times/solveMoments.ts`), planning moment seconds from bounds, preferences, events, cuts, wanted curve times, readers and passed state through `prepareGround`, `solvePlan`/`solveCurves`, `passEvent` and `callOff`. It is a generic schedule solver independent of motion/rig semantics and performs no mass, gravity, equilibrium or simulation work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: A plan is solved once initially and replanned only from events/cuts that change later time; passed seconds are preserved and no excluded physics runs.
- Direct calculation: Bounds/preferences are assembled directly into linear time constraints by `prepareGround`/`beginPlan`; simple bounds are solved directly, and `solveCurves` handles curve-wanted durations.
- Solving: Free moment times are solved as minimax relative preference subject to bounds/cuts/events; events/cuts replan only from their second, and contradictions return nearest times with `conflict`.
- Decomposition: The plan splits at events and call-off cuts; each prefix before the change is fixed and only the remaining plan is re-solved.
- Bounds: Bounds must hold within tolerance; contradictions/missed preferences are reported in `missed`/`unmet`, rings name every statement/limit, and exhausted search becomes `undecided`.
- Simplification: `isNoOpCut` detects unchanged replans; `passed`/curved cache reuses prior seconds; earlier plans are not recomputed.
- Approximation: Time solutions meet each bound within the time tolerance; `undecided` names a search without settlement, with nearest seconds returned.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`solve` builds one plan state at a time and recomputes only after events/cuts; it stores no global cache and returns both the latest plan and `before` when a call-off changed the future. Passed seconds are input state, not hidden state; rerunning with the same inputs gives the same plan.

- satisfied: true
