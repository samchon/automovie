# src/services/AutoMovieKinematicsTouchFinding.ts#AutoMovieKinematicsTouchFinding.count

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Tallies how many discovered touches belong to each body by updating an existing body-count map (`src/internal/contact-resting/countTouches.ts`). Contains no motion-, action-, character-, or rig-specific branches. Exercised across time scales `[0.1, 10]` (incrementing and decrementing without dropping below `0`) in `src/services/AutoMovieKinematicsTouchFinding.test.ts`. Runtime implementation (`countTouches.ts`) is clean at `625f83ab1e5` (`AutoMovieKinematicsTouchFinding.ts` diff removed old inline JSDoc comments only) and the full `AutoMovieKinematicsTouchFinding.test.ts` suite passed in `unit (engine)` (`job/162444779882`, passing subset of 934/935 Kinematics test files, 6,380/6,381 tests, 0 skipped; sole failure `AutoMovieKinematicsMotionAddition.test.ts:193` is unrelated).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Short-circuits immediately and returns `counts` unchanged by reference when `touches.length === 0` (`AutoMovieKinematicsTouchFinding.test.ts:85-86`, landed in `787ddb011c8`, asserts `count(c1, [], 1) === c1` and `count(c1, [], -1) === c1`).
- Direct calculation: reviewed and applied. Direct O(touches) counting pass with zero solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `count`.
- Decomposition: reviewed and applied. Isolated pure map updater for touch-limit accounting (independent of any upstream cap constant).
- Bounds: reviewed and applied. Clamps decremented counts at `Math.max(0, ...)` so counts never go negative (`AutoMovieKinematicsTouchFinding.test.ts:88-89`).
- Simplification: reviewed and applied. Copies `new Map(counts)` only when `touches.length > 0`.
- Approximation: reviewed and not applicable. Exact integer tally.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Returns `counts` by identity on empty input (`AutoMovieKinematicsTouchFinding.test.ts:85-86`, landed in `787ddb011c8` and passed in `87/87`) with no global caches or `WeakMap`, requiring zero preparation and zero playback solves.

- satisfied: true

# src/services/AutoMovieKinematicsTouchFinding.ts#AutoMovieKinematicsTouchFinding.drop

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Removes discovered-touch limits from `IPassState` at or after a given step index when a leg or moment reopens (`src/internal/contact-resting/withoutTouches.ts`). Contains no motion-, action-, character-, or rig-specific branches. Exercised in `src/services/AutoMovieKinematicsTouchFinding.test.ts` across unrelated stagings (`PERSON_LIFTS_STAGING`, `EXCAVATOR_DIGS_STAGING`) and time scales (passed `2/2` in locked Vitest at `21:52:46 KST` and `job/162466227603` on `805bc0edea7`, Kinematics 935/935 files, 6,391/6,391 tests).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. `src/internal/contact-resting/withoutTouches.ts` lazily clones `state.limits` only when an entry actually drops or filters, and returns `state` unchanged by identity when neither `limits` nor `durations` changes (`AutoMovieKinematicsTouchFinding.test.ts` passed `2/2` in locked Vitest at `21:52:46 KST`).
- Direct calculation: reviewed and applied. Direct map filtering with zero solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `drop`.
- Decomposition: reviewed and applied. Separates limit-state invalidation (`drop`) from touch-list truncation (`keep`).
- Bounds: reviewed and not applicable. Exact step-index cutoff.
- Simplification: reviewed and applied. `src/internal/contact-resting/withoutTouches.ts` parses step numbers via `indexOf("/")` and `slice(...)` instead of `step.split("/")[1]` and copies `limits`/`durations` only on actual modification (`AutoMovieKinematicsTouchFinding.test.ts` passed `2/2` at `21:52:46 KST`).
- Approximation: reviewed and not applicable. Exact key filtering.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Pure state-transition helper returning `state` by identity when nothing is dropped, with no global caches or `WeakMap`, requiring zero preparation and zero playback solves (`AutoMovieKinematicsTouchFinding.test.ts` passed `2/2` in locked Vitest at `21:52:46 KST` and `job/162466227603`, Kinematics 935/935 files, 6,391/6,391 tests).

- satisfied: true

# src/services/AutoMovieKinematicsTouchFinding.ts#AutoMovieKinematicsTouchFinding.find

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Discovers new solid-law contact touches and releases over a timed leg (`src/internal/contact-resting/findTouches.ts`), checking active solid laws, excluding already-joined links (while keeping directed solid lower bounds active over open-below measure goals) and loose-run intervals, locating exact crossing instants via clearance queries, and reporting remaining unresolved contacts/releases without preparing another round when `exhausted: true`. Contains no motion-, action-, character-, or rig-specific branches. Delegates clearance scanning to `AutoMovieKinematicsClearanceMeasuring`, part touch indexing to `partTouches` (#9094), touch moment lookup to `prepareTouchMoments`, and joins/motion indexing to internal helpers. Verified in `src/services/AutoMovieKinematicsTouchFinding.test.ts` (`job/162466227603`, Kinematics 935/935 files, 6,391/6,391 tests) and Astra's locked Vitest run on `7214c7f4769` + WIP (`21:53:12 KST`, 16 selected files, 160/160 passed including `findTouches.test.ts`, `findTouches.joins.test.ts`, `partTouches.test.ts`, `appendTouches.test.ts`, `playLeg.test.ts`, and `stayOutside.test.ts` 16/16).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Short-circuits immediately when `laws.size === 0`, lazily populates `names`, `numbers`, `joins`, `activeCounts`, and `cachedMotion` (`readMotion`) only when solid pairs require them, skips intervals already joined or driven by a loose run, and skips preparing another round when `exhausted: true` (`playLeg.test.ts` verifies `15/31` prior rounds -> 2 plays and release at 0, `16/32` -> 1 play with zero repeat preparation and precise remaining 2s witness; `partTouches.test.ts` verifies `#9094` `36/136` and `64/256` -> `8/16`, `ended 0/0`, `write 1/0/1`, all passed in 134/134 run at `21:47:41 KST`).
- Direct calculation: reviewed and applied. Checks active solid-law intervals and join exclusions directly before invoking clearance root finding.
- Solving: reviewed and applied. Invokes continuous clearance crossing localization only on active unjoined solid pairs that have not exceeded the `#7528` contact round budget.
- Decomposition: reviewed and applied. Evaluates solid-law pairs independently per body pair and caches per-call lookup tables (`names`, `numbers`, `joins`, `activeCounts`, `cachedMotion`).
- Bounds: reviewed and applied. Uses `tolerance.distance` when snapping crossing instants near `begin`/existing touches, and bounds total search rounds explicitly via the documented `#7528` compile budget `ROUNDS_OF_BODY = TOUCHES_OF_BODY = 8` per body (`src/internal/contact-resting/TOUCHES_OF_BODY.ts`: no spatial tolerance bounds finite-time bounce accumulation; at exhaustion the last played motion stands and any unresolved meeting or release is reported, verified across `2/4` bodies in `playLeg.test.ts` and `findTouches.test.ts` at `21:47:41 KST`).
- Simplification: reviewed and applied. Lazy memoization of `joins`, `activeCounts`, and `cachedMotion`, direct `isRunAt` checks in `findTouches.ts`, `prepareTouchMoments.ts` indexed moment lookup (`8/16` touches reduced from `12/20` key reads to `4/4` early, `11/19` late, `12/20` absent, `4/4` restore), and `#9094` `partTouches.ts` indexing (`8/16` vs `36/136` and `64/256`, `ended 0/0`, `write 1/0/1`) passed in Astra's 160/160 locked Vitest run (`21:53:12 KST`).
- Approximation: reviewed and applied. Relies on conservative continuous clearance bounds from `AutoMovieKinematicsClearanceMeasuring` and snaps near-crossing times only when `Math.abs(gapAt(near) ?? Infinity) <= tolerance.distance`, reporting unresolved contacts/releases explicitly at budget exhaustion (`playLeg.test.ts`, `findTouches.test.ts`, `stayOutside.test.ts` 16/16 passed at `21:47:41 KST`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Caches `names`, `numbers`, `joins`, `activeCounts`, and `cachedMotion` locally per `find` invocation, passes caller-supplied `clearances` explicitly with no global caches or `WeakMap`, avoids repeat preparation on `exhausted: true`, and preserves exact repeat/restore parity (`16` selected files, `134` passed at `21:47:41 KST` on `7214c7f4769` + WIP including `findTouches.test.ts`, `partTouches.test.ts`, `playLeg.test.ts`, and `stayOutside.test.ts` 16/16), requiring zero playback solves.

- satisfied: true

# src/services/AutoMovieKinematicsTouchFinding.ts#AutoMovieKinematicsTouchFinding.keep

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Retains previously discovered touches that remain valid when a moment moves from `before` to `after`, preserving preceding contacts in order while reopening later releases (`src/internal/contact-resting/keepTouches.ts`). Contains no motion-, action-, character-, or rig-specific branches. Exercised across time scales `[0.1, 10]`, within-tolerance shifts `[2, 2.0005, 1.9995]` with a zero-visit getter spy (`visits === 0`), and forward/backward moment shifts preserving individual object identity without mutating input touches in `src/services/AutoMovieKinematicsTouchFinding.test.ts`. Runtime implementation (`keepTouches.ts`) is clean at `625f83ab1e5` (`AutoMovieKinematicsTouchFinding.ts` diff removed old inline JSDoc comments only) and the full `AutoMovieKinematicsTouchFinding.test.ts` suite passed in `unit (engine)` (`job/162444779882`, passing subset of 934/935 files, 6,380/6,381 tests; sole failure `AutoMovieKinematicsMotionAddition.test.ts:193` is unrelated).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Fast-paths `before === after || touches.length === 0` and `first === Infinity`, returning the input `touches` array unchanged by identity with zero element visits (`visits === 0` verified by property getter spy in `AutoMovieKinematicsTouchFinding.test.ts`, passed in `625f83ab1e5` `unit (engine)` `job/162444779882`, passing subset of 934/935 files, 6,380/6,381 tests; sole failure `AutoMovieKinematicsMotionAddition.test.ts:193` is unrelated).
- Direct calculation: reviewed and applied. Single linear scan over `touches` comparing timestamps against `Math.min(before, after)` with zero solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `keep`.
- Decomposition: reviewed and applied. Separates touch-list retention (`keep`) from pass-state limit invalidation (`drop`) and new touch discovery (`find`).
- Bounds: reviewed and applied. Exact timestamp cutoff at `Math.min(before, after)`.
- Simplification: reviewed and applied. `src/internal/contact-resting/keepTouches.ts` (`89b6b3e6621`) replaced `flatMap` wrapper arrays and `[old, now]` tuple allocations with a lazy copy-on-write plain loop (`kept ??= touches.slice(0, index)`), returning `touches` unchanged when no entry changes (`AutoMovieKinematicsTouchFinding.test.ts:32-35`, `visits === 0` within tolerance and `visits === 1` on `keep(5, 6) === touches`, passed in `89b6b3e6621` `32/32`).
- Approximation: reviewed and not applicable. Exact timestamp comparison.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses unchanged `touches` arrays by identity (`visits === 0` verified by getter spy in `AutoMovieKinematicsTouchFinding.test.ts`) and preserves individual surviving touch object references without mutating input, with no global caches or `WeakMap`. Runtime implementation is clean at `625f83ab1e5` and the full `AutoMovieKinematicsTouchFinding.test.ts` suite passed in `unit (engine)` (`job/162444779882`, passing subset of 934/935 files, 6,380/6,381 tests; sole failure `AutoMovieKinematicsMotionAddition.test.ts:193` is unrelated).

- satisfied: true

# src/services/AutoMovieKinematicsTouchFinding.ts#AutoMovieKinematicsTouchFinding.lay

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Projects discovered touches onto a staged reading as synthetic contact statements and refreshes statement reads when the staging changes (`src/internal/contact-resting/layTouches.ts`, using `appendTouches.ts` and `prepareTouchMoments.ts`). Contains no motion-, action-, character-, or rig-specific branches. Delegates read discovery to `passes.findReads` with unit key `${staging.staging.id}/touches`. Exercised in `src/services/AutoMovieKinematicsTouchFinding.test.ts` across unrelated stagings (`PERSON_LIFTS_STAGING`, `EXCAVATOR_DIGS_STAGING`) and time scales (passed `2/2` in locked Vitest at `21:52:46 KST` and `job/162466227603` on `805bc0edea7`, Kinematics 935/935 files, 6,391/6,391 tests), and through Astra's `160/160` contact-resting/playLeg run (`21:53:12 KST`, including `appendTouches.test.ts` reducing `8/16` touch key reads from `12/20` to `4/4` early, `11/19` late, `12/20` absent, `4/4` restore).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Returns the original `staging` and `reads` unchanged by identity (`laid.staging === staging && laid.reads === reads`) when `laid === staging`, avoiding any call to `passes.findReads` when no touches modify the staging (`AutoMovieKinematicsTouchFinding.test.ts` passed `2/2` at `21:52:46 KST`).
- Direct calculation: reviewed and applied. Direct statement projection with zero solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `lay`.
- Decomposition: reviewed and applied. Delegates read recomputation back through the injected `passes.findReads` dependency rather than duplicating read analysis.
- Bounds: reviewed and not applicable. Exact statement projection.
- Simplification: reviewed and applied. Identity short-circuit (`laid === staging`) avoids unnecessary read recomputation and names only newly appended touch moments via `momentKeys`.
- Approximation: reviewed and not applicable. Exact statement mapping.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Threads `passes.findReads` explicitly and returns `staging` and `reads` unchanged by identity when `laid === staging`, with no global caches or `WeakMap`, requiring zero playback solves (`AutoMovieKinematicsTouchFinding.test.ts` passed `2/2` at `21:52:46 KST` and Astra's `134/134` contact-resting/playLeg run passed at `21:47:41 KST`).

- satisfied: true
