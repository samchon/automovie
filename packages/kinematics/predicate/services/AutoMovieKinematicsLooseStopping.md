# src/services/AutoMovieKinematicsLooseStopping.ts#AutoMovieKinematicsLooseStopping.moverOf

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Decides whether a loose body or part is driven by simulation, carrier lag, or body pose from declared statements overlapping the body's lifetime (`src/internal/loose-running/moverOfLoose.ts`). General across whole bodies (`loose === null`) and loose sheet/cord/joint parts across unrelated rigs (`CLOTHED_RIG` and custom rigs in `src/services/AutoMovieKinematicsLooseStopping.test.ts`), delegating policy selection to `AutoMoviePhysicsLooseFollowing.choose` with zero solves. Earlier checks passed (935/935 Kinematics files, 6,391/6,391 tests).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Returns `"simulation"` immediately when `loose === null` or the loose part is missing without reading `staging.statements`, and skips statements whose interval does not overlap `[seconds[from], seconds[to]]` (`AutoMovieKinematicsLooseStopping.test.ts` verifies zero `staging.statements` reads via `Proxy` when `loose === null`, previously passed).
- Direct calculation: reviewed and applied. Evaluates `statedBy` directly from resolved statement types and delegates directly to `AutoMoviePhysicsLooseFollowing.choose`.
- Solving: reviewed and not applicable. Discrete declaration classification with no solver or simulation.
- Decomposition: reviewed and applied. Separates kinematics statement traversal (`statedBy`, `isOnPart`, `isReached`) from physics mover policy (`AutoMoviePhysicsLooseFollowing.choose`).
- Bounds: reviewed and applied. Filters statements strictly by interval overlap (`seconds[resolved.from]! <= seconds[to]! && seconds[from]! <= seconds[resolved.to]!`).
- Simplification: reviewed and applied. `src/internal/loose-running/moverOfLoose.ts` checks `frames[0]` and `frames[1]` directly instead of allocating `frames.slice(0, 2)` and replaced `staging.statements.flatMap(...)` with a single plain loop collecting only non-null `statedBy` entries; `bodiesOfRequest.ts`/`looseKey.ts`/`groupLoose.ts`/`orderRequests.ts` removed intermediate spreads and duplicate `moverOfLoose` calls (`looseKey.ts` uses zero-JSON injective length-prefixed keys; previously passed).
- Approximation: reviewed and not applicable. Exact discrete classification.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless per call with no global cache or `WeakMap`, delegating policy to `@automovie/physics`, avoiding intermediate statement arrays in a single linear pass, and preserving exact classification across statement types (`contact`, `relation`, `cut`, `shape`, `meeting`, `influence`) and edit/restore parity (`AutoMovieKinematicsLooseStopping.test.ts`, previously passed).

- satisfied: true

# src/services/AutoMovieKinematicsLooseStopping.ts#AutoMovieKinematicsLooseStopping.stiffen

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Builds stiff rest-shape `AutoMovieKinematicsMotionWriting.ILoose` records for all non-joint loose parts (`sheet`, `cord`, etc.) across each body's lifetime (`src/internal/loose-running/stiffLoose.ts`). General across unrelated rigs (`CLOTHED_RIG`, custom `pendulum-banner` with passive `"joints"` + `"cord"`, and rigid `stone` rig in `src/services/AutoMovieKinematicsLooseStoppingStiffen.test.ts` and `src/services/AutoMovieKinematicsLooseStopping.test.ts`, previously passed across 935/935 Kinematics files and 6,391/6,391 tests, with local results of `85/85` and `4/4`) with no rig-specific branches and zero solves.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. `src/internal/loose-running/stiffLoose.ts` skips rigid bodies and `"joints"` loose parts without reading `seconds` or allocating intervals (`AutoMovieKinematicsLooseStoppingStiffen.test.ts` verifies `secondReads === 0` on rigid-only staging via `Proxy`, `"joints"` part omission, and two unrelated loose rigs, previously passed `85/85` and `4/4`).
- Direct calculation: reviewed and applied. Copies `matter.rest` directly into `Float32Array` with zero-initialized `speeds` in one plain loop over bodies and loose parts.
- Solving: reviewed and not applicable. Zero solving or simulation.
- Decomposition: reviewed and applied. Independent per body and per loose part.
- Bounds: reviewed and applied. Uses safe `step = interval.end > interval.start ? interval.end - interval.start : 1` so zero-length intervals retain `step === 1` (`AutoMovieKinematicsLooseStoppingStiffen.test.ts`, previously passed `85/85` and `4/4`).
- Simplification: reviewed and applied. `stiffLoose.ts` replaced nested `bodies.flatMap` and `loose.flatMap` wrapper arrays with direct plain loops and lazy `interval`/`parts` allocation only when a non-joint loose part is present.
- Approximation: reviewed and not applicable. Exact rest-shape conversion to `Float32Array` playback samples.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless per call with no global cache or `WeakMap`; prepares playback-ready stiff loose buffers once before motion writing, requiring zero playback solves (`AutoMovieKinematicsLooseStoppingStiffen.test.ts` verifies unrelated rigs, `"joints"` omission, `secondReads === 0` on rigid bodies, zero-length `step === 1`, and restore parity, previously passed `85/85` and `4/4`).

- satisfied: true

# src/services/AutoMovieKinematicsLooseStopping.ts#AutoMovieKinematicsLooseStopping.stop

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Truncates loose-part simulation courses at `second` by keeping runs that already ended at or before `second` and re-simulating only a run that spans across `second` up to `second` (`src/internal/loose-running/stopLoose.ts`, delegating fluid laws including `#8930` `water.volume` forwarding in `src/internal/outside-influence/readLaws.ts`). General across all loose courses and requests, delegating physics stepping to `simulateLoose` (`@automovie/physics`) and finding extraction to `findingsOf`. Verified in `src/services/AutoMovieKinematicsLooseStopping.test.ts` and `src/internal/loose-running/simulateLoose.test.ts` and the earlier suite (935/935 Kinematics files, 6,391/6,391 tests).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Skips building `byMembers` map and skips `simulateLoose` whenever no course has a run crossing `second` (`across === undefined`), verified on non-crossing courses via `Proxy` in `AutoMovieKinematicsLooseStopping.test.ts` (zero `requests` reads and preserved run identity, previously passed).
- Direct calculation: reviewed and applied. Lazily indexes active crossing `requests` once into `byMembers` (`Map<string, ILooseRequest>`) instead of rescanning `requests` per crossing course.
- Solving: reviewed and applied. Invokes `simulateLoose` only for courses with a run strictly crossing `second` (`interval.start < second && second < interval.end`), starting from the end of the preceding run (`ended.at(-1) ?? course.before`).
- Decomposition: reviewed and applied. Handles each `ILooseCourse` independently and attaches stopped findings onto `last.findings` without mutating the original `course.runs`.
- Bounds: reviewed and applied. Filters requests strictly to `seconds[one.from]! < second && second < seconds[one.to]!` so re-released members match only the crossing request.
- Simplification: reviewed and applied. `src/internal/loose-running/stopLoose.ts` folds the prior `course.runs.filter(...)` and `course.runs.find(...)` passes into a single plain loop collecting `ended` and `across` together alongside lazy `byMembers` construction (`AutoMovieKinematicsLooseStopping.test.ts`, previously passed).
- Approximation: reviewed and not applicable. Exact delegation to `simulateLoose` up to `second`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Preserves already-ended runs (`ended`) by identity without re-simulating them and stores no global cache or `WeakMap`. `src/services/AutoMovieKinematicsLooseStopping.test.ts` (previously passed) and `src/internal/loose-running/simulateLoose.test.ts` (earlier checks, 6,391/6,391) verify non-crossing run reuse with zero `requests` reads, crossing stop re-simulation, finding isolation without input mutation, and edit/restore parity.

- satisfied: true
