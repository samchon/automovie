# motion-core map

The motion pipeline below was inspected at [`6e5eef9ea8`](https://github.com/samchon/automovie/tree/6e5eef9ea8) on 2026-12-13. The [handover](motion-core-handover.md#evidence-for-the-motion-pipeline) records measurements and remaining questions. The ownership, solver history and issues from [Owned paths](#owned-paths) onward describe the 2026-12-10 investigation at `481696a63f`.

## From a target to a displayed pose

Resolve what must meet and when before choosing how the body gets there. A target may already be known when the expensive work begins. Different elbows, grip turns and paths can reach the same point. The displayed pose must also satisfy contact, joint range, clearance and speed throughout the action.

1. Resolve the end effector and target in their material frames. Record the contact window, orientation or free axes, and whether the target is fixed at an event or follows a moving frame. Read a known partner path at the event time for a single encounter. During sustained contact, bind the shared frame and evaluate it at the requested time.
2. Place keys at the entry, approach, contact, release and exit events the action uses. Add a via point for a required arc or a demonstrated obstruction. Preserve through-velocity at a passing key and impose rest only where the action stops. A via point constrains where the path goes. A control point may shape a curve without lying on it. Neither requires a change of curvature sign.
3. Prepare the curve and its timing. For a straight rest-to-rest reach of length `L` over duration `T`, the engine's [minimum-jerk profile](https://github.com/samchon/automovie/blob/6e5eef9ea8/packages/engine/src/internal/keyframes/motion-sampling/prepareMinimumJerk.ts) uses `s(u) = 10u³ − 15u⁴ + 6u⁵` for normalized time `u`. Peak speed is `1.875 L / T`. This gives a direct duration bound for that point. Check rotating tool tips and joint rates separately. [Flash and Hogan](https://pubmed.ncbi.nlm.nih.gov/4020415/) studied unconstrained planar arm movement.
4. Check the displayed curve between keys as well as at them. Keep authored constraints on contact times. [Arm timing](https://github.com/samchon/automovie/blob/6e5eef9ea8/packages/motions/src/internal/arm-trajectory/timing/prepareHumanArmTrajectoryTiming.ts) pins the hold and retimes transports on a fixed geometric path. Recheck moving obstacles and targets at the changed times. [Pham and Pham](https://arxiv.org/abs/1707.07239) and [toppra](https://github.com/hungpham2511/toppra) separate path geometry from the admissible speed along it.
5. Bind the final segment coefficients and frame readers. A first query at three seconds must work without asking the caller for earlier poses. A polynomial on a known interval takes constant work per channel. A uniform grid admits direct indexing. Irregular keys can require a binary search, and the number of active channels and dependent frames still matters. Check shuffled, reverse and repeated reads against a fresh preparation.

### Shared and moving targets

For a handshake, [prepareHumanMeetingShare](https://github.com/samchon/automovie/blob/6e5eef9ea8/packages/motions/src/internal/meeting-contacts/prepareHumanMeetingShare.ts) derives both role frames from one meeting and its clock. [The clasp search](https://github.com/samchon/automovie/blob/6e5eef9ea8/packages/motions/src/internal/meeting-contacts/human-clasp/prepareChoose.ts) checks reach at the clasp and both extremes of the pump. With free turns it offers 13 turns per hand, filters each hand, then compares the surviving pairs. The shared target removes reciprocal targeting while leaving up to 169 pairs to compare per call.

When one action reads another, [preparePlaceDemandedHumanPerformer](https://github.com/samchon/automovie/blob/6e5eef9ea8/packages/motions/src/internal/human-performance-reading/preparePlaceDemandedHumanPerformer.ts) can extend the placed prefix during preparation. For a dependency cycle within the same meeting it holds the last placed pose. A cycle outside that meeting yields a participant refusal. Count prefix extensions separately from retries and from calls to a prepared reader. The cycle rule alone gives no bound on the cost of placing a prefix.

### What the comparison implementations establish

[ozz-animation's two-bone IK](https://github.com/guillaumeblanc/ozz-animation/blob/master/src/animation/runtime/ik_two_bone_job.cc) uses a target and a pole vector to determine a bend plane. Use that model to evaluate a direct limb solution when the pole and target are known. A second hand on a rigid camera adds a shared transform and collision constraints. [ozz-animation's sampler](https://github.com/guillaumeblanc/ozz-animation/blob/master/src/animation/runtime/sampling_job.cc) uses a mutable sampling context and optional seek data. Its behaviour on a seek depends on the keys and available index. Measure random access separately from sequential playback.

## Owned paths

- `packages/engine/**` except `src/film/AutoMovieEngineDefaultKeypointBones.ts` (render-perf until #3542 closes) and the render-perf files the dossier's cross-owner lines name.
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

## Flexion-coupled ceilings (#4369)

A joint constraint carries two optional flexed ceilings, `abductionFlexed` and `twistFlexed` (`IAutoMovieFlexedCeiling`: the flexion at which the ceiling is fully raised and the raised maximum). `joint-rom/prepareFlexedCeiling` owns the reading: the neutral maximum in extension, rising linearly to the flexed maximum at the stated flexion. Every reader takes it from there: the joint-range scan, validation, clamp, projection scores, swivel interval, digit fit and the arm and ankle fits. The hip's external rotation rises from the neutral range's maximum to 58.9 degrees at 90 degrees of flexion (Ore, Nasic and Riad 2020, Heliyon 6(8):e04713, Table 2; Ganokroj et al. 2021, BMC Musculoskelet Disord 22:618, Table 3); landed in e6dc51b9db.

The body fit's QP variable boxes read the default range of motion raw (`prepare-human-fit-variables-bounds`), so neither coupling bounds a whole-body fit; it did not for abduction before #4369 either.

## Arm frame grid

`readHumanArmFrameGrid(...instants)` is the one owner of the arm planner's admission grid: equal pieces no longer than `HUMAN_ARM_TRAJECTORY_STEP` (1/30 s) between consecutive given instants. `humanArmTrajectoryGrid(span)` delegates to it.

## Lazy kernel preparation (`??=`)

Law-design forbids a stage that looks up whether a value is already computed. 41 files in the owned paths prepare a kernel or a buffer with `??=` inside a returned closure (grep `??= *prepare|??=$`). `prepareFitHumanLimbKey` was rewritten to prepare its kernels for the key kinds its caller serves. The others remain, among them `reach/recourse.ts` (`fixedFit`), `arm-trajectory/solver/*`, `quadratic/prepareHumanQuadraticInteriorRun.ts`, `engine/src/internal/motion-chain/prepareChainFitAt.ts`, `prepareSolveChainFit.ts`, `kinematicsPrepareFitHingedChainCandidate.ts`.

## Issues found already resolved on HEAD

- #4893: `prepareHumanMeetingShare` rethrows every failure but the typed missing-performer refusal unchanged; `prepareHumanMeetingShare.test.ts` "passes a failure that is not a missing performer through unchanged" guards it.
- #4897: `grip.preshapePeak` is 0.65, cited to Jeannerod 1984's band centre (`f012d66d82`). Capture acceptance unverified.

## Cross-owner requests serviced

- #4986 (motion-combat): `Flight.takeoff` with one foot carries a running entry. `prepareOneFootPushCourse` already blends the entry's linear velocity into the requested one; only the blanket still-stance refusal stood in the way. A two-foot push still starts from rest, and either push refuses an entry that turns (`angular`), which neither course models.
- #4969 (motion-combat): the wrist stays at 80 degrees of extension. No normative weight-bearing wrist extension of healthy adults was found; the loaded measurement that exists is trained gymnasts' hand-forearm angle at back-handspring impact, mean 95 degrees (range 77 to 119), about 85 degrees of extension (McLaren et al. 2015, Int J Sports Phys Ther, PMC4458921). It does not reach the 90 a vertical forearm needs, so the handstand meets the range through the issue's own fix: arm lean and chest tip.
- #4923 (motion-everyday): the missing primitive was a lateral counterpart of `Base.footwork`'s `sink`, not contact release (authoring already releases a base's contacts through `releaseHumanContacts`). `Base.footwork` takes `weight` keys: the hips shift toward one foot by a share of the way from the feet's centre to that ankle, with no step; the far leg's reach caps the height.
- #4971 (motion-combat): since 6ee83dbbd5 and 9e9ce546fc the sprint start, the martial-art forms and the stance phrases key their arms with `AutoMovieMotionHumanReach.arm`, so the choku-zuki pace refusal left with the arm planner.
- `meeting` stroke (motion-everyday, handshake pump): centred sine about the joined contact since 9378ae0087.
- #5035 (scaffold-cli): `IAutoMovieEnactAction` and `AutoMovieEngineArchitecture.validateBuiltPopulation` no longer name the retired production builder (7e29e9a2d7).

## Commits

- 8e799e6ca2 (round 1, 38 files): equal-piece arm frame grid (#4971), bracketed walk-pace root (#5001), sco tolerance in body-fit rows' millimetres with sco's trust box kept (#5004), `serves` limb-key kernels, custody in `Base.footwork`/`Base.dip` (#4987 part 1), footwork `weight` keys (#4923 template side), running one-foot takeoff (#4986), arm fixtures encoding rest through the forward shoulder chart, tests reading drawn variations, asserted discriminants (#4883).
- 9378ae0087: `prepareHumanPostureRawTranslated` copies on write instead of `structuredClone`, so a goal family's readers survive (#5017 knights; the seating, posture-curve and working-seat readers no longer deep-copy either); the `meeting` stroke is a centred sine.
- 76254a6cbd: checkpoint regressions; the unfinished #5003 heel roll reverted.
- e6dc51b9db: Close #4369, flexion-coupled hip external rotation.
- 7e29e9a2d7: Refs #5035.

## Open

- #5017 talking-hands: `readHumanArmFrameGrid` refuses a non-finite instant (9378ae0087). That guard is runtime type validation and goes once the instant's source is found: the gesture span is `{0, strokeStart, retract, end}` of `prepareStroke`'s phases, whose transports are `max(timed, arcs(...))`; `arcs` reads `prepareHumanArmObservationReachingPose` (Fitts-style aimed time plus `peak / maximumSpeed`). A NaN instant makes no loop (`Math.max(1, NaN)` is NaN), so the failing instant is infinite or huge.
- #5003 core part: footwork stance keys are planted on the ball (mtp contact), so the limb fit rolls the trailing heel about it past the dorsal range; only a landing bounds the pelvis by the ankle's unloaded range. motion-everyday can then take `WORKOUT_DANCE_STEP` from a dance study instead of the ankle range.

## Verification log

- 2026-12-10 03:00-03:06: the arm-trajectory units (4 failed, 3 passed) reproduce CI's failures on HEAD. Suspected cause, not yet verified: `armTrajectoryReading`'s rest encodes clinical zero (a hanging arm) instead of each bone's bind neutral.
