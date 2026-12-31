# src/services/AutoMovieKinematicsOpeningClearance.ts#AutoMovieKinematicsOpeningClearance.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Compiler admits the path and body ids, selects the opening and attaches locations to errors. Kinematics splits the requested interval at holder changes and jumps, prepares link travel and returns ordered witnesses or unresolved spans. Physics proves separation. A preparation failure discards partial pieces and returns the findings.

An earlier check passed all five `src/services/AutoMovieKinematicsOpeningClearance.test.ts` cases and four `src/internal/opening-clearance/provePairs.test.ts` cases, including two moving boxes, a fixed cylinder and passing spheres (16 of 16 including coordinate tolerance). In an earlier check, Compiler passed all 30 cases in `measurePartClearance.test.ts`, `prepareCompilerCrossingRoute.test.ts` and `defaultPartSceneTolerance.test.ts`. They cover carried loads, coupled leaves, replacement, restoring a route and undecided clearance.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Creating the reader makes zero bounds requests. The first crossing asks twice, once per solid list. Alternating full and short requests eight and sixteen times adds none.
- Direct calculation: reviewed and applied. Held ancestors supply the cuts. The prepared travel supplies positions and variation directly. Resting blockers have identity placement and zero variation.
- Solving: reviewed and applied. Physics must decide separation between samples. A route needs every interruption and asks for one slack above the gap. A single verdict uses two slacks for rounding. Only an upper bound below the original gap establishes a breach.
- Decomposition: reviewed and applied. Whole proofs retry only open pairs on their own spans. The three-ball test records [1, 2, 3], [1], [2]. An untested pair stays unresolved.
- Bounds: reviewed and applied. Refinement starts at 0.001 and 0.00001 m and scales down for small gaps or solids with a 1e-12 m floor. Whole proofs allow 4 times the rounded-up count of millisecond intervals plus 1024 placements per request.
- Simplification: reviewed and applied. A span without jumps reuses its first travel. In the passing-ball control, the refined interval is under 0.08 s and takes at most half the placements of the full second.
- Approximation: reviewed and not applicable. No fitted trajectory replaces the original law. A missing span retries the full interval. The finer breach agrees with a full proof within 1e-5 m and 0.0005 s.

The moving door handover cases in `AutoMovieKinematicsOpeningClearance.test.ts` counted 18 and 34 preparations per side before path reuse. An earlier Kinematics check passed 204 of 204 tests in twelve files, including all seven opening cases and four pair proofs. The earlier Compiler run passed 25 of 25 in `measurePartClearance.test.ts` and `prepareCompilerCrossingRoute.test.ts`.

In earlier testing, both modes of `AutoMovieKinematicsOpeningClearance.test.ts` reported 0.75 m for a gap of 0.75 + 2⁻⁵⁶ m. The opening reader copied the rounded witness distance. `provePairs` and `prepareOpeningClearance` now compare and report the upper endpoint from Physics. Both controls passed in the 25 selected cases in earlier testing. The full Kinematics suite remains unchecked.

In earlier testing, the nine public opening cases and four `provePairs.test.ts` cases passed in a run of 36 tests. An earlier independent review confirmed the upper endpoint in both modes. An earlier check passed 100 selected checks in ten files including the opening and pair proofs. These local runs cover the opening unit cases. Package CI on the combined changes remains pending.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each reader owns its Physics preparation functions and an extent per immutable solid list. Changing the traveler or interval changes the answer. Restoring the request reproduces the ordered result. A fresh reader gives the same result with two new bounds requests. `prepareOpeningClearance.ts` keeps the current path only, scoped to one reader. The motion identity, ordered body indices and exact time range determine the sequence of holder and jump cuts. A different path replaces it. On either side of the handover, `writtenCurves` now reads the door placement once. Eight or sixteen gap edits and restorations add no reads. A fresh reader adds one per side in reverse request order. Both complete answers agree, including the interruption at 0.75 seconds only for the wider gap. A failed preparation retains no findings or clearance verdict. The failure and undo control below verifies current locations.

The extents lay in a `WeakMap` until now. They lie in a plain map of the reader, which ends with its playback or route. The key is the same solid list, so a reader prepares each extent once as before, and the verdict rests on the source. `%i opening requests share extents and keep crossings separate by traveler and time` and `%i moving door requests reuse supplied bounds through edits and undo` have not run since. These runs, independent review and CI are open.

- satisfied: true

# src/services/AutoMovieKinematicsOpeningClearance.ts#AutoMovieKinematicsOpeningClearance.IProps.bounds

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Compiler supplies an optional lookup for previously prepared solid bounds from `measurePartClearancePieces.ts`. Kinematics uses it in `prepareOpeningClearance.ts` when choosing refinement distances. Geometry owns the shape bounds. In earlier testing, all five `src/services/AutoMovieKinematicsOpeningClearance.test.ts` cases passed. Moving doors exercise supplied bounds and stationary obstacles exercise the fallback. In an earlier check, Compiler passed the three suites listed above, including carried and coupled obstacles.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. The box tests count zero lookups during preparation and two on the first crossing. Repeating requests eight or sixteen times adds none.
- Direct calculation: reviewed and applied. Use the available evaluator at identity placement or ask Geometry to prepare the missing one. Cylinders use their diameter and length, meshes use transformed vertices and terrain gives no finite extent.
- Solving: reviewed and not applicable. This callback supplies bounds. Physics handles continuous separation.
- Decomposition: reviewed and applied. Each immutable solid list has its own extent. Travelers and resting obstacles contribute independently to the minimum.
- Bounds: reviewed and applied. The largest coordinate span sets each box extent. The minimum requested extent constrains the refinement scale. The moving door and traveler each cause one evaluation at the first crossing. A replacement door adds one.
- Simplification: reviewed and applied. `solidExtent` now consults the callback only for shapes that need an evaluator. The repaired cylinder requires zero lookups. Its box traveler requires one. The moving door controls require just three evaluations across 8 or 16 alternating edits and restorations.
- Approximation: reviewed and not applicable. The extent governs refinement and never supplies a clearance verdict.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A map local to the prepared reader retains extents by solid list. The box controls restore the original request after a traveler change and compare the complete result with a fresh reader. Changing only the moving door adds one lookup and evaluation. Restoring it adds none. A fresh reader in the opposite order adds three and returns identical complete results. No extent preparation occurs during playback.

The counts come from the `WeakMap` that this map replaced. Both have the same key and are filled at the same place, so the verdict rests on the source. A run on it, independent review and CI are open.

- satisfied: true

# src/services/AutoMovieKinematicsOpeningClearance.ts#AutoMovieKinematicsOpeningClearance.IProps.report

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Kinematics calls `report` on travel and solid preparation errors in `prepareOpeningClearance.ts`. Compiler supplies a function in `measurePartClearancePieces.ts` to attach the bodies location. In earlier testing, the failed opening preparation test in `src/services/AutoMovieKinematicsOpeningClearance.test.ts` passed alongside all four successful cases. The Compiler suites listed above passed in earlier testing.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. A throwing callback guards both clear and blocked requests against reporting a preparation failure. Two empty hulls produce two calls, in declaration order. Repairing both with a cylinder produces none.
- Direct calculation: reviewed and applied. The caller maps the error kind, value, expectation, reason and remedy to one located finding.
- Solving: reviewed and not applicable. This callback performs no feasibility search.
- Decomposition: reviewed and applied. Both preparation failures use the same ordered loop. Compiler owns diagnostics and Kinematics owns interval selection.
- Bounds: reviewed and applied. Preparation failure returns no blocked or undecided pieces and an unadmitted result. A blocked crossing alone does not invoke the callback.
- Simplification: reviewed and applied. One traversal of the returned issues preserves their order. The measured valid path makes zero calls.
- Approximation: reviewed and not applicable. No interpolation or inferred clearance enters error reporting.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The prepared reader uses the callback supplied with each request. It does not cache findings. An invalid request at `$.before`, a repaired crossing and undo at `$.after` give two, zero and two calls. Both findings use the new location after undo. A fresh reader reproduces them in order and returns the same empty partial results. The callback neither prepares travel nor runs during playback.

- satisfied: true
