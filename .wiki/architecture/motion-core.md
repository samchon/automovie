# motion-core map

Shared motion machinery `motion-core` owns, and the causes found across it. Verified 2026-12-09 on `campaign/performance`.

## Owned paths

- `packages/engine/**` except `src/film/AutoMovieEngineDefaultKeypointBones.ts` (render-perf until #3542 closes).
- `packages/motions/src/{authoring,grammar,posture,perform,chain,body,law,audit,entity,legged,affordance,scene}/**`.
- `packages/motions/src/internal/<x>/` for every `<x>` the dossier's routing does not give motion-combat or motion-everyday: `arm-*`, `base`, `body-fit`, `evaluator`, `reach*`, `guard-pose`, `weapon*`, `locomotion`, `walk-*`, `tasks`, `meeting-*`, `human-performance-*`, `prepared-tracks`, `jump`, `footwear`, `prop-custody`, `scene`, `test` and the solvers they call (`.wiki/issues/dossier.md` § Routing decisions).
- `packages/interface/src/{motion,pose,skeleton,physics,entity,geometry,core,authoring,buildup,harness,expression,validation,io,model}/**`, except `motion/IAutoMovieMotionHuman<Family>*` files of another owner's public family.

## Solvers

| Solver | Owner | Units | SQP settings |
| --- | --- | --- | --- |
| Body fit (`prepareHumanBodyFitFit`) | `internal/body-fit` | variables cm and degrees, rows mm | `HUMAN_BODY_FIT_SEQUENTIAL_CONVEX`: constraint tolerance read in mm rows (0.1 mm, #5004); trust box left at sco's 0.1 in cm and degrees |
| Arm optimiser (`human-arm-optimiser/prepareOptimise`) | `internal/arm-trajectory` | coordinates near a degree, rows mm | `TRAJECTORY` (trajopt settings read in those units) |
| Carried coupling fit | `internal/assisted-transitions` | metres | sco defaults as stated |
| Reach attitude | `internal/arm-joint-range` | radians | sco defaults as stated |

Sco's defaults (`HUMAN_SEQUENTIAL_CONVEX_DEFAULTS`) are trajopt's, stated for radians and metres. A solver with other units reads them in its own.

The trust box is not a pure unit conversion. Scaling the body fit's box to a radian's worth of degrees (5.7 units) let one step swing a foot about 9 cm, past the exterior rows' contact window (`NEAR`, 0.04 m); the mount test's stirrup foot then ended 6.6 mm inside the arch. Trajopt keeps its check distance above what a step can move (Schulman et al. 2014, IV-A). Open research: size the box from `NEAR` and the farthest lever a variable moves (a per-variable box), or widen `NEAR` with the box, before raising it for speed.

## Arm frame grid

`readHumanArmFrameGrid(...instants)` is the one owner of the arm planner's admission grid: equal pieces no longer than `HUMAN_ARM_TRAJECTORY_STEP` (1/30 s) between consecutive given instants. `humanArmTrajectoryGrid(span)` delegates to it. `HUMAN_ARM_FRAME_STEP` was a duplicate of the step and is gone.

## Lazy kernel preparation (`??=`)

Law-design forbids a stage that looks up whether a value is already computed. 41 files in the owned paths prepare a kernel or a buffer with `??=` inside a returned closure (grep `??= *prepare|??=$`). `prepareFitHumanLimbKey` was rewritten to prepare its kernels for the key kinds its caller serves. The others remain, among them `reach/recourse.ts` (`fixedFit`), `arm-trajectory/solver/*`, `quadratic/prepareHumanQuadraticInteriorRun.ts`, `engine/src/internal/motion-chain/prepareChainFitAt.ts`, `prepareSolveChainFit.ts`, `kinematicsPrepareFitHingedChainCandidate.ts`.

## Issues found already resolved on HEAD

- #4893: `prepareHumanMeetingShare` rethrows every failure but the typed missing-performer refusal unchanged; `prepareHumanMeetingShare.test.ts` "passes a failure that is not a missing performer through unchanged" guards it.
- #4897: `grip.preshapePeak` is 0.65, cited to Jeannerod 1984's band centre (`f012d66d82`). Capture acceptance unverified.
- #4865: the style machinery fills `manner.effort`, `intensity`, `pace` and `variation` of every action whose manner admits them (`human-performance-style/HUMAN_STYLE_MANNER.ts`); the one stale test (`perform/AutoMovieMotionHumanStyle.test.ts`) expected Effort unsupported on walk.

## Cross-owner requests serviced

- #4986 (motion-combat): `Flight.takeoff` with one foot carries a running entry. `prepareOneFootPushCourse` already blends the entry's linear velocity into the requested one; only the blanket still-stance refusal stood in the way. A two-foot push still starts from rest, and either push refuses an entry that turns (`angular`), which neither course models.
- #4969 (motion-combat): the wrist stays at 80 degrees of extension. No normative weight-bearing wrist extension of healthy adults was found; the loaded measurement that exists is trained gymnasts' hand-forearm angle at back-handspring impact, mean 95 degrees (range 77 to 119), about 85 degrees of extension (McLaren et al. 2015, Int J Sports Phys Ther, PMC4458921). It does not reach the 90 a vertical forearm needs, so the handstand meets the range through the issue's own fix: arm lean and chest tip.
- #4923 (motion-everyday): the missing primitive was a lateral counterpart of `Base.footwork`'s `sink`, not contact release (authoring already releases a base's contacts through `releaseHumanContacts`). `Base.footwork` takes `weight` keys: the hips shift toward one foot by a share of the way from the feet's centre to that ankle, with no step; the far leg's reach caps the height.
- #4987 part 2 (`Everyday.kneel` hands) is motion-everyday's public folder; part 3 (travel NaN while holding) needs a reproduction.

## Commits

- 8e799e6ca2 (round 1, 38 files): equal-piece arm frame grid (#4971), bracketed walk-pace root (#5001), sco tolerance in body-fit rows' millimetres with sco's trust box kept (#5004), `serves` limb-key kernels, custody in `Base.footwork`/`Base.dip` (#4987 part 1), footwork `weight` keys (#4923 template side), running one-foot takeoff (#4986), arm fixtures encoding rest through the forward shoulder chart, tests reading drawn variations, asserted discriminants (#4883).
- Gesture tempo: `GESTURE_TEMPO` scales the preparation AND the retraction (`prepareStroke`'s `back = timed`); the stale comment that said the retraction keeps its named length was corrected in 8e799e6ca2.

## Verification log

- 23:09 verify-batch-1: aborted 23:18, yielded to tests-ci (second to start).
- 23:23-23:34 verify-batch-2: the B cases ran (3 red: gesture tempo x2, style armSwing); the A unit half failed to load its profile config (scratchpad outside node_modules; fixed by importing vitest's config by path).
- 23:42 verify-batch-2a: stopped by the supervisor at 23:47, stacked on an active watch pass at 0.26 GB free RAM. Before the kill it showed 3 red body-fit exterior tests, all from 8e799e6ca2's unit fix (the tests' 1e-7 m was the old unit confusion; now sco's 1e-4 m).
- Queue rule since then: a slot opens only with a free lock AND a completed watch pass newer than the edits (type-watch.md); verify-batch-3 (all pending changes, one slot) waits for the next checkpoint pass.

## Pending (uncommitted, verified by verify-batch-3)

- Test follow-ups to 8e799e6ca2: body-fit exterior/fit tests at sco's 1e-4 m; gesture tests reading the drawn tempo for preparation and retraction; style test comparing the swing-only style.
- #5017 talking-hands, first half: `readHumanArmFrameGrid` refuses a non-finite instant (`parameter`, `instants[i]`) instead of allocating to the array limit. The gesture's non-finite span instant itself is still to be reproduced.
- #5017 knights: `prepareHumanPostureRawTranslated` copies on write instead of `structuredClone`; a moved goal's family is wrapped so its `at`/`atPrepared` goals move too, keeping key, identity, owner and `choose`. The water entry's `fixedShape.ts` and `prepareHumanFlightFeetFirstWaterEntry.ts` change only top-level fields, so they now copy shallowly. Still open, because their read contract hands callers a mutable deep copy (which a family's readers and its `owner` identity cannot survive): `posture-curves/createHumanPostureCurve.ts`, `locomotion/human-seating/prepare.ts`, `rider-placement/equestrian/prepareWorkingSeatRidePlan.ts`. The fix there is the contract: a read is an immutable value, copied on write by whoever changes it.
- #5003 (core part): footwork stance keys are planted on the ball (mtp contact), so the limb fit rolls the trailing heel about it past the dorsal range; only a landing bounds the pelvis by the ankle's unloaded range. motion-everyday can then take `WORKOUT_DANCE_STEP` from a dance study instead of the ankle range.

## Round 2 findings (not yet fixed)

- #5017 talking-hands: `readHumanArmFrameGrid` allocates without bound on a non-finite span instant. A NaN instant makes no loop (`Math.max(1, NaN)` is NaN), so the instant is +Infinity or huge. The gesture span is `{0, strokeStart, retract, end}` of `prepareStroke`'s phases, whose transports are `max(timed, arcs(...))`; `arcs` reads `prepareHumanArmObservationReachingPose` (Fitts-style aimed time plus `peak / maximumSpeed`), finite for finite arcs. Next: the grid refuses a non-finite instant with a typed `parameter` refusal, and a reproduction of the first take names the span.
- #5017 knights: `prepareHumanPostureRawTranslated` deep-copies the posture with `structuredClone`, but `IAutoMovieHumanLimbGoal.family` legitimately carries functions (`choose`, `at`, `prepare`), so cloning throws `DataCloneError`. The fix is in core, not in the producer: translate the moved goals copy-on-write and keep aliasing (a digit goal aliasing a limb goal). A family's alternative goals are read in the source frame, so a translated goal with a family must also translate what `at`/`atPrepared` return while keeping the family's `owner`/`identity`.
