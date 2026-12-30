# src/services/AutoMovieKinematicsMeetingTime.ts#AutoMovieKinematicsMeetingTime.find

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Finds the earliest instant in an interval at which one or two bounded movers (`goers`) can cover the Euclidean gap to a moving or standing target (`src/internal/moment-times/findMeeting.ts`). Pure kinematic interception primitive independent of any rig, link, or staging statement (`src/services/AutoMovieKinematicsMeetingTime.test.ts`), reading the target solely through `props.target` and optional certified lower bound `props.enclose`. Runs zero pose solves or physics simulations. Earlier checks passed (935/935 Kinematics files, 6,391/6,391 tests).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. For standing targets (`standing: true`), caches the target after the opening and takes at most 2 target readings (`a stationary gap over %i seconds takes a bounded number of readings` asserts `reads <= 2 && limits <= 32`); when `enclose` certifies `[second, interval.end]` or `[second, windowEnd]` unreachable, skips interior stepping (`certifiedReads === 2` vs `9` in `moving-target crossing refinement stops at tolerance/4...`, and `enclose handles mixed null and certified spans across cuts...` proves interior step `1.5` is skipped, previously passed).
- Direct calculation: reviewed and applied. Inverts the monotone standing distance law directly (`standingMeeting`) and checks exact readiness/wish jump instants (`readyMeeting`).
- Solving: reviewed and applied. Refines non-exact moving-target crossings within the certified bracket `[low, high]` using bracketed Illinois regula falsi with bisection fallback, stopping when `high - low <= tolerance / 4` (or `1e-12 * max(1, |high|)`) and returning the feasible `high` endpoint (`residual <= 0`).
- Decomposition: reviewed and applied. Separates distance-cover laws (`coverDistance`, `joinCovers`, `maxMeetingCover`), standing inversion (`standingMeeting`), and moving-target stepping/refinement (`findMeeting`).
- Bounds: reviewed and applied. Uses `enclose` outward lower bounds against `maxMeetingCover` to prune unreachable spans; distinguishes certified `missed` from uncertified `undecided` when `certify: true` (`refines convex moving-target crossings within tolerance/4 while distinguishing sampled bracket from global certification`); guards against non-advancing floating-point steps (`second + step <= second`) and preserves feasible endpoints alongside `undecided` on interior probe failures.
- Simplification: reviewed and applied. Caches standing target reads, tracks a monotonic `cutCursor` across sorted unique `cuts`, caches `nextReady` per `(previousRate, second)` in `src/internal/moment-times/findMeeting.ts` instead of running `goers.flatMap(...).map(...)` on every step, avoids double `excludes(second, nextSecond)` when `nextSecond === nextCut`, and halves stale regula-falsi weights.
- Approximation: reviewed and applied. Uncertified moving targets are sampled at `step`, so crossings opening and closing strictly between samples report `undecided` when `certify: true` without `enclose` (instead of falsely certifying a miss); Illinois refinement checks the original `target` law at every probe and certifies `residual <= 0` within `tolerance / 4`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless per call with no module-level cache or `WeakMap`, zero playback solves, ordered target warnings on success and failure, mixed null/certified `enclose` span handling across cuts, and exact restore parity (`AutoMovieKinematicsMeetingTime.test.ts`, previously passed).

- satisfied: true

# src/services/AutoMovieKinematicsMeetingTime.ts#AutoMovieKinematicsMeetingTime.IProps.enclose

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Caller-supplied callback contract providing a certified lower bound on the Euclidean target gap over `[from, to]`, or `null` when `[from, to]` cannot be certified (`src/services/AutoMovieKinematicsMeetingTime.ts`, consumed by `excludes` in `src/internal/moment-times/findMeeting.ts`). General callback interface independent of any rig or target source; `findMeeting` delegates bound certification to the caller without hardcoding target geometry. Previously checked in `src/services/AutoMovieKinematicsMeetingTime.test.ts` (earlier results across 935/935 Kinematics files, 6,391/6,391 tests).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. `findMeeting` invokes `enclose` only for non-standing targets and skips stepping across `[second, interval.end]` or `[second, windowEnd]` whenever `enclose(from, to) > maxMeetingCover(goers, to, endSlack)` (`certifiedReads === 2` in `moving-target crossing refinement stops at tolerance/4...`, and `targetReads.includes(1.5) === false` in `enclose handles mixed null and certified spans across cuts`, previously passed).
- Direct calculation: reviewed and applied. Single numeric comparison against `maxMeetingCover` decides whether an entire span can be skipped.
- Solving: reviewed and not applicable. Callback contract; no solving inside the interface method itself.
- Decomposition: reviewed and applied. Decouples target-specific spatial bounding (owned by the caller) from time stepping and root refinement (owned by `MeetingTime`).
- Bounds: reviewed and applied. Requires a certified lower bound; `null` conservatively treats the span as uncertified (`uncertified = true`) so `certify: true` emits `undecided` rather than a false `missed` verdict (`enclose handles mixed null and certified spans across cuts`, previously passed).
- Simplification: reviewed and applied. `src/internal/moment-times/findMeeting.ts` skips the duplicate `excludes(second, nextSecond)` check when `nextSecond === nextCut`.
- Approximation: reviewed and applied. Only prunes when the certified lower bound strictly exceeds `maxMeetingCover`; falls back to stepping and sampling whenever `enclose` returns `null` or a non-excluding bound.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Callback receives explicit `[from, to]` intervals with no hidden state or global cache, handles mixed `null` and certified bounds across `cuts` without duplicate checks, requires zero playback solves, and preserves exact restore parity (`AutoMovieKinematicsMeetingTime.test.ts`, previously passed).

- satisfied: true
