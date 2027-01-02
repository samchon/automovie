# src/services/AutoMovieKinematicsMeetingTime.ts#AutoMovieKinematicsMeetingTime.find

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`find` delegates to `findMeeting` (`src/internal/moment-times/findMeeting.ts`), which finds the first second at which one or two movers can cover the distance to a reader-supplied target using `coverDistance`, `joinCovers`, `standingMeeting` and the `enclose` bound callback. It is a generic reachability/timing query, reads no rig and no mass/gravity/equilibrium/simulation path, and relays target errors.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: A standing target takes at most two readings; otherwise samples and bracket searches touch only the asked interval and departures/cuts, with zero excluded physics work.
- Direct calculation: Cover distance is evaluated directly by `coverDistance`/`joinCovers` from goer limits and wishes; standing targets invert the monotone law directly with `standingMeeting`.
- Solving: Moving brackets refine the crossing with bracketed regula falsi to `tolerance / 4` and guaranteed feasible endpoint; no dynamics simulation or physics fallback runs.
- Decomposition: One/two goers share `joinCovers`; intervals split at departures, readiness and `cuts`, and each halved span is searched earlier-first when `enclose` is present.
- Bounds: `enclose` bounds exclude spans whose certified lower gap exceeds `maxMeetingCover`; exhausted halving or unresolved crossings become `undecided`, never tolerance relaxation.
- Simplification: Standing cases avoid stepping, jump/readiness boundaries are tested directly, and `pending` readings avoid re-reading a halved endpoint.
- Approximation: Time between samples is refined to the stated tolerance with `certify`/`enclose`; without a lower bound the answer is explicitly sampled and may miss a between-reading crossing.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`find` is stateless and prepares no curves or frames; it calls the target reader and optional `enclose` callback only as needed and does not retain readings across calls. Within one call, `pending` and standing cached readings are reused without changing results.

- satisfied: true

# src/services/AutoMovieKinematicsMeetingTime.ts#AutoMovieKinematicsMeetingTime.IProps.enclose

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IProps.enclose` is a caller-supplied callback type giving a certified lower bound on the Euclidean gap over `[from,to]` or `null`. It is host/Geometry-provided and Kinematics itself performs no mass, gravity, equilibrium or simulation work for it; `findMeeting` treats a `null` result as unbounded and falls back to sampling/bisection.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: The callback is invoked only for candidate spans during halving/checking; there is no library implementation or extra body work here.
- Direct calculation: The callback value is used directly in `excluded` against `maxMeetingCover`; no curve or pose is evaluated by this declaration.
- Solving: No solver or dynamics starts here; the callback only prunes spans when its lower bound proves impossibility.
- Decomposition: Each queried subinterval is passed separately by `findMeeting` during earlier-first halving.
- Bounds: The contract explicitly requires a certified lower bound; `null` marks uncertified spans and is not treated as proof.
- Simplification: A positive prune avoids stepping through certified-clear interiors.
- Approximation: The lower bound is exact-by-contract from the caller; Kinematics adds no approximation and reports uncertified spans.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The callback carries no cache in Kinematics and is invoked directly from `findMeeting` for each requested span; no prepared state is stored or reused across requests.

- satisfied: true
