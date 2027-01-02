# src/services/AutoMovieKinematicsTimeSetting.ts#AutoMovieKinematicsTimeSetting.open

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`open` delegates to `openMoments` (`src/internal/schedule-setting/openMoments.ts`), listing staging moments, undecided event moments, call-off cuts, and readers. It is a generic schedule-introspection helper with no mass, gravity, equilibrium, or simulation work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: One pass over statements and choices; only event instants, cut statements, and readers are collected, with no body, span, or physics work.
- Direct calculation: Lists are built directly from staging statements and choices and `approachOf`/`lastBegin` metadata.
- Solving: No coordinate or target solve.
- Decomposition: Events, cuts, and readers are separated per statement and choice; choices always add event moments.
- Bounds: Records planned moments and cuts without deciding seconds; no tolerance or bound is changed.
- Simplification: Chooses earliest approach start once per cut statement; returns staging moments by reference.
- Approximation: Exact structural list; no numeric approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`open` is stateless per call and builds fresh lists from the staging; no cache is kept.

- satisfied: true

# src/services/AutoMovieKinematicsTimeSetting.ts#AutoMovieKinematicsTimeSetting.set

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`set` delegates to `setTimes` (`src/internal/schedule-setting/setTimes.ts`), which schedules staging moments and way timings from authored durations, joint-rate limits, riding supports, and geometric arrival windows across arbitrary rigs and actions. Excluded impact and gravity-flight timing has been removed: `setTimes.ts` removes `strikesAt` (setting `impacts: () => new Map()`), `stretchPhases.ts` returns `null` from `indexGravityFlights`, and `way-playing/playWay.ts` / `path-playing/playWay.ts` never read `staging.staging.gravity` or run gravity-balanced banking.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Declared durations, way limits, and active geometric arrivals are processed compactly, with zero impact-impulse, gravity-flight, mass, or equilibrium work.
- Direct calculation: Moments are solved directly by `solveTimes` (`AutoMovieKinematicsMomentTimes`) from declared bounds and preferences; way times use `AutoMovieKinematicsPathTiming.time` directly.
- Solving: Solves only clock-time linear bounds (`solveTimes`) and way duration limits, with zero dynamics starts, zero physics fallbacks, and zero weighing.
- Decomposition: Declared bounds come first, rig limits next, and round-found durations last; leg decisions preserve passed seconds bit-for-bit and re-solve only remaining time.
- Bounds: Conflicting moment bounds report explicit findings without relaxing `staging.staging.tolerance.time`; passed seconds stay exact.
- Simplification: `setTimes` lets `solveTimes` identify yielding preferences directly, avoids redundant rate passes when initial seconds match (`sameAsInitial`), and skips gravity-flight scans completely.
- Approximation: Time bounds meet within declared time tolerance; second-pass bank/rate timing runs only when authored rate limits require longer intervals.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`set` is stateless across requests, builds the timed schedule explicitly from its `leg`, `state`, `ways`, and `passes` inputs with zero module-level cache, and agrees identically across repeated calls and edits.

- satisfied: true

# src/services/AutoMovieKinematicsTimeSetting.ts#AutoMovieKinematicsTimeSetting.settle

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`settle` delegates to `settleMoments` (`src/internal/schedule-setting/settleMoments.ts`), which removes or settles statements and bodies whose moments never come and adjusts intervals and ends. It is a generic time-domain staging transform with no mass, gravity, equilibrium, or simulation calculation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Fast paths return the same staging when no moment is infinite, arrival, or cut; otherwise only affected bodies and statements are mapped.
- Direct calculation: Infinite moments set body and statement bounds directly; `muteStatement`/`arrivalGoal` transform only affected declarations.
- Solving: No coordinate or target solve.
- Decomposition: Bodies and statements are transformed independently with unchanged arrays shared.
- Bounds: Infinite starts and ends are mapped to empty or no-time states; taken cuts filter only active cuts; no tolerance change.
- Simplification: Early bailout when unchanged; shared empty int array and original arrays for unchanged sections.
- Approximation: Exact structural settle of infinite times; no numeric approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`settle` is stateless and preserves input object references when unchanged; it retains no cache.

- satisfied: true
