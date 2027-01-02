# src/services/AutoMovieKinematicsTouchFinding.ts#AutoMovieKinematicsTouchFinding.count

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`count` delegates to `countTouches` (`src/internal/contact-resting/countTouches.ts`), updating per-touch round counts by +/-1 with a lower bound of 0. It is a pure bookkeeping helper over touch keys with no mass, gravity, equilibrium, or simulation calculation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Empty touch list returns the input map; otherwise one pass over touches.
- Direct calculation: Each key's count is updated directly with `Math.max(0, old + by)`.
- Solving: No solve or simulation.
- Decomposition: Each touch key is independent.
- Bounds: Counts never go below zero; no tolerance.
- Simplification: Copies the map only when there are touches, preserving shareability otherwise.
- Approximation: Exact arithmetic bookkeeping.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`count` is stateless and returns a new Map when changed; callers reuse the count state explicitly across rounds.

- satisfied: true

# src/services/AutoMovieKinematicsTouchFinding.ts#AutoMovieKinematicsTouchFinding.drop

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`drop` delegates to `withoutTouches` (`src/internal/contact-resting/withoutTouches.ts`), removing durations and limits attached to touch-added moments and statements from pass state. It is a pure pass-state filter with no mass, gravity, equilibrium, or simulation calculation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Only limits and durations referencing touch-added indices beyond base moments and statements are removed; existing maps are shared when unchanged.
- Direct calculation: Each limit and duration is checked directly against `moments.length`/`statements.length` and filtered.
- Solving: No solve or simulation.
- Decomposition: Limits are filtered per step; durations are filtered as one list.
- Bounds: Keeps entries strictly inside base staging indices; no tolerance.
- Simplification: Shares `state.limits`/`state.durations` objects when no entry changes; copies Map only on first deletion.
- Approximation: Exact index filtering.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`drop` is stateless and returns the original state when unchanged, letting callers compare identity for reuse without a cache.

- satisfied: true

# src/services/AutoMovieKinematicsTouchFinding.ts#AutoMovieKinematicsTouchFinding.find

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`find` delegates to `findTouches` (`src/internal/contact-resting/findTouches.ts`), which excludes automatic undeclared contact and impact detection from Kinematics by returning `{ next: null, open: [], fresh: [] }` directly with zero `strikesOf`, `arrivesAt`, `prepareGapReader`, `partTouches`, or automatic collision-response work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Constant O(1) return with zero automatic contact detection, strike arrival, mass, gravity, equilibrium, or unrequested collision work.
- Direct calculation: Returns `{ next: null, open: [], fresh: [] }` directly.
- Solving: Zero solves, zero dynamics starts, zero physics fallbacks, and zero weighing.
- Decomposition: Single direct O(1) exclusion return.
- Bounds: No tolerances altered; no automatic touches inserted.
- Simplification: Eliminates draft motion writing, pair scans, and gap-reader setup completely.
- Approximation: No approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`find` is completely stateless per call, allocates no readers or caches, and returns identical empty results on every call.

- satisfied: true

# src/services/AutoMovieKinematicsTouchFinding.ts#AutoMovieKinematicsTouchFinding.keep

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`keep` delegates to `keepTouches` (`src/internal/contact-resting/keepTouches.ts`), dropping or marking touches affected by moved timestamps using `before`/`after` and tolerance. It is a pure state-filtering helper with no mass, gravity, equilibrium, or simulation calculation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Returns the same list when inputs, seconds, or touches are empty or unchanged; otherwise scans moments and touches once.
- Direct calculation: Compares `before`/`after` counts against `tolerance` and filters touches by `moment`/`second`/`until` directly.
- Solving: No solve or simulation.
- Decomposition: Moments are checked independently; touches are filtered in input order.
- Bounds: Uses the supplied time tolerance for moved-moment detection; no other tolerance.
- Simplification: Copies the touch list lazily only after the first drop or modification.
- Approximation: Exact comparison to tolerance; no numeric fitting.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`keep` is stateless and returns original list identity when nothing changes, allowing caller reuse without hidden state.

- satisfied: true

# src/services/AutoMovieKinematicsTouchFinding.ts#AutoMovieKinematicsTouchFinding.lay

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`lay` delegates to `layTouches` (`src/internal/contact-resting/layTouches.ts`), which excludes automatic touch-relation insertion from Kinematics by returning the caller's `staging`, `reads`, `demand`, and `leg` unchanged with `touches: []` and zero `appendTouches` or `findReads` calls.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Constant O(1) pass-through with zero automatic contact insertion, moment synthesis, or excluded physics work.
- Direct calculation: Returns `{ success: true, value: { staging, reads, ...kept, leg, touches: [] } }` directly.
- Solving: Zero solves, zero dynamics starts, zero physics fallbacks, and zero weighing.
- Decomposition: Single O(1) pass-through with no statement or read mutation.
- Bounds: Preserves caller staging and reads verbatim without altering tolerances.
- Simplification: Eliminates `appendTouches`, `prepareMomentKey`, and `passes.findReads` recomputation.
- Approximation: Exact identity preservation; no approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`lay` is completely stateless per call, retains no cache, and preserves exact caller staging and reading identity.

- satisfied: true
