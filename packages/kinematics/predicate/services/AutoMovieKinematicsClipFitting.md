# src/services/AutoMovieKinematicsClipFitting.ts#AutoMovieKinematicsClipFitting.fit

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Transfers a recorded animation clip onto any resolved rig without inverse-kinematics pose solves, outputting ordinary staging statements (base, root path, contact relations, end paths), start pose, and an accuracy report (`src/internal/clip-fitting/fitClip.ts`). General across unrelated rigs and topologies (excavator arm, 2/4/6-legged walkers, arbitrary N-link chains, slides, channels, loose cords, and mirrored axes in `src/services/AutoMovieKinematicsClipFitting.test.ts`), with no motion-, action-, character-, or rig-specific branches. Delegates math and curve primitives to `@automovie/geometry` and internal clip-fitting helpers; runs zero iterative IK solves or dynamics simulations. Earlier checks passed (935/935 Kinematics files, 6,391/6,391 tests).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Skips full rig sweep (`rested`) when only a single root attitude pair is mapped without direction alignment, chains, ends, or contacts; skips `prepareClipFrames` and `sampleClip` when `declaredTravel` handles direct tracks; lazily sweeps `bodyAt(index)` only for frames actually read; skips `findRigCoordinates` when `map.channels` is empty and skips `fitContactPlaces` when `spans` is empty. `AutoMovieKinematicsClipFitting.test.ts` (`a declared carrier needs no sampler or rig sweeps for %i native pieces`, `1, 16, 32`) proves `copies === 0`, `joints === 0`, and `stretches === 0` on direct carriers, positive work when rotation is added (`copies > 0`), and `copies === 0, joints === 0` on restore.
- Direct calculation: reviewed and applied. Transfers attitudes in world space analytically via quaternion compositions (`transferAttitudes`), computes uniform scale directly from bearing chains (`measureClipScale`), and derives contact holds analytically from support-relative polynomials (`prepareTouchMotion`).
- Solving: reviewed and applied. Uses zero iterative IK solves or physical simulations; only isolates contact span edges via root finding in `findContactSpans` when contact timing is `"found"`.
- Decomposition: reviewed and applied. Separates input validation (`settleClipFit`), clip sampling (`sampleClip`), contact span detection (`visitTouchPlans`), attitude transfer (`transferAttitudes`), key reduction (`keyClipPoses`), and statement emission (`writeClipStatements`).
- Bounds: reviewed and applied. Clamps mapped channels and joint angles to rig limits while reporting `clipped` and `residual`, enforces refinement budgets with explicit `undecided` warnings on exhaustion, and deduplicates identical inferred contact queries via `searches` map (`repeated and distinct probe`, `Bound retained clip keys as well as error callback work for smooth spans of %i pieces`, `a direct cut keeps both limits without probing %i holds`).
- Simplification: reviewed and applied. `src/internal/clip-fitting/fitClip.ts` keys `searches` by numeric `spotKey` hash + exact `sameSpot` equality check (removing `JSON.stringify`), populates `timeToFrame` in a plain loop without intermediate tuple arrays, and shares module-level `IDENTITY_ROOT` inside `compareSeam` (zero per-call `Float64Array` allocation).
- Approximation: reviewed and applied. Reduces clip poses into cubic keys within `tolerance.distance`, `tolerance.angle`, and `tolerance.time` (`keyClipPoses`, `checkClipClock`, `Bound retained clip keys as well as error callback work for smooth spans of %i pieces`), reports worst errors in `report.error`, and emits explicit `undecided` warnings when sampling, clock precision, carrier velocity, or hold estimation cannot be bounded within tolerance (`positive scale controls need no uncertain rotation`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Prepares clip link tables, frame readers, and body sweep helpers once per `fit` call, memoizing `bodyAt(index)` and deduplicating identical contact searches within the call, with no module-level cache or `WeakMap`, zero playback solves, and verified zero-sweep/zero-copy edit and restore parity (`a declared carrier needs no sampler or rig sweeps for %i native pieces` in `AutoMovieKinematicsClipFitting.test.ts`, previously passed).

- satisfied: true
