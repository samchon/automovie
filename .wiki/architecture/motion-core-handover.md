# motion-core handover

State of motion-core's work when user order 11 stopped every subagent (received by the lead at 12:59 KST, 2026-12-10). Written 13:03 to 13:06 KST by the r4 successor worker, at HEAD `3832057a67` of `campaign/performance`; the WIP commits' SHAs added at 13:22. Resume from this page, [`motion-core.md`](motion-core.md) and the dossier's `### motion-core` section and Cross-owner requests.

## Finished

| Commit | What | CI |
| --- | --- | --- |
| `5fc163f758` (r4) | `docs(wiki)`: the eight motion-core pages link relatively, the 6.7 s claims are corrected, `rebaseline.md` notes the cross-frame ring, #4865 leaves the resolved list | docs only; pushed by the lead: `test-build` 48465049730, `build` 48465049741 and `test-run` 48465049812 ran on it |
| `8e799e6ca2`, `9378ae0087`, `76254a6cbd`, `e6dc51b9db` (`Close #4369`), `7e29e9a2d7` (#5035) | r1 to r3, described in [`motion-core.md`](motion-core.md#commits) | `test-run` 48455450282 (`ae1f44c458`) holds them all |
| `4d49c901a2` (#5036), `35ee859a3f` (#5026), `8a4bda2657` (#4883), `6252543828` (#5009), `726b013312` (arm fixture at rest), `2aeeee1283` (gesture draws) | r3, pushed with `2aeeee1283` | `test-run` 48440540451 (`2aeeee1283`) onward |

`test-run` 48455450282 still failed these motion-core suites: Base (neutral swim path, swim modes and strokes), Intercept catch, Meeting mixed rig, Reach (ankle cross, "reach face" past the 120 s budget at 142.4 s, strike), Repeat meeting, Step locomote turn, Weapon strike, WeaponStageBlade hanging guard, SeatedTransitions, `prepareFitHumanLimb`, `prepareMountHang` (2), `crossAnkleEntry`, Gait (walk, walk in place), Touch shoulder pat. Court (motion-combat's file) fails on the walk datum below. Peers' reds with a motion-core cause: Fencing and Melee cuts (sword landing chooser), `prepareStandingExercise` (3, declared flights), StageFight headbutt, sprint set (2, `IBear`).

## Unverified WIP commits

After the user's 13:03 to 13:07 decision (commit everything, push, continue on a 64 GB device), each row below was committed from 13:06 to 13:21 as an unverified work-in-progress commit, its SHA in the topic cell. Every commit body starts with "Unverified". Only `prepareSeatedMaterial.test.ts` was run (2 of 2 passed, 11:15, `pnpm test` in `packages/motions`). The batch that verifies the rest is under [Next round](#next-round). The `.wiki/issues/dossier.md` edit deleting the two serviced triage-wiki lines (machine-path links, #4865) goes in with triage-wiki's last dossier commit.

| Topic (issue) | Paths | Change |
| --- | --- | --- |
| Compiled slots (#5036 step 3), `f655f3a4db` unverified | engine `internal/subject-description/describeInstance.ts`, `internal/render-inventory/{measureInventoryPopulation,measureRenderInventory,prepareRenderModelCitations}.ts` | Drop the fallbacks on compiled instance-set fields (`prototype`, `rotation`, `scale3`, `prototypes`). `instancePrototypeChoices` keeps its `??`: it reads authored designs, where `prototypes` is optional. |
| Required instance sets (#5022), `e72cf66477` unverified; scaffold-cli's `e5044161e3` made the field required | engine `populationRuntime/AutoMovieEnginePopulationRuntime.test.ts` | Drops the absent-`instanceSets` case. The `?? []` in `materializeCompiledInstanceSetInventory.ts:14` goes once scaffold-cli's `Close #5022` commit lands (none at 12:39). |
| Soft-body messages (#5037), `4f4c67ecda` unverified | engine `internal/soft-body-wearable/{read,select}ProductionLiveWearableSoftBodies.ts` and their tests, `soft/softBodyLiveWearable.test.ts` | Messages name "the live wearable soft-body selection". |
| Test dedup (#5009), `cd6a833c48` unverified | engine `internal/physical-playback/{prepareCompletedPhysicalOwnership,prepareCompletedPhysicalPlaybackBreaks,prepareLivePhysicalPlaybackBreaks,prepareSamplePhysicalOwnership}.test.ts` | Each duplicated case kept once, at its contract's owner. |
| Body sex (#5057), `c8dbf8edfe` unverified; its test imports `humanFixtureBody` twice (lines 96 and 98), which `test-build` refuses: delete line 98 | interface `motion/IAutoMovieMotionHumanBody.ts` (`sex?`); motions `internal/body-kinematics/createHumanBody.ts`, `body/AutoMovieMotionHumanBody.ts` (`create`'s 4th argument), `body/AutoMovieMotionHumanBody.test.ts`, `internal/test/motions/humanFixtureBody.ts` | The body carries the person's sex for laws measured by sex. Lands with two consumers outside motion-core, both uncommitted: motion-combat's `IAutoMovieMotionHumanAthletics.ts` (drops `params.sex`) and `gallery/src/playground/package/PlaygroundBodies.ts` (passes anthropometry and `sexOf`). |
| Seat affordance (#4984), `69104ba8c3`, its unit test run (2 of 2) | motions `internal/material-contact/geometry/prepareSeatedMaterial.ts`, new `prepare-seated-material/seatAffordance.ts`, `prepareSeatedMaterial.test.ts`; interface `IAutoMovieMotionHumanSeated.ts` (`point` doc) | A carrier with no `point` sits on its one `seat` affordance; none or several refuse `seat.point`. Verified 11:15. |
| Scoot measure (#4977), `88beab8baa` unverified | interface `IAutoMovieMotionHumanBase.ts` (`IMeasureScoot`, `IScootMeasure`); motions `authoring/AutoMovieMotionHumanBase.ts` (`measureScoot`), new `internal/base/baseMeasureScoot.ts` and test, new `internal/foot-support/shift/slideSeconds.ts`, `shift/plan.ts` | Publishes the slide's seconds and its seat events' shares (unweight over the first 15 %, provisional). |
| Declared flights (#4885), carried by `88beab8baa` (shared interface file), unverified | interface `IAutoMovieMotionHumanBase.ts` (`ISupport.flights`, `ISupportFlight`, `contacts` doc) | Declared, not implemented: `prepareHumanKeyedSupport` reads no flight. Implement it ([design](#declared-flights-4885)) or drop the declaration before committing. |
| Bearing hand shape and frame (#5004), `3d726ba125` unverified | interface `IAutoMovieMotionHumanBearing.ts` (`shape`, `align`); motions `authoring/AutoMovieMotionHumanBearing.ts`, `internal/bearing/bearingBear.ts` and test | A sprinter's set hand bears as a `bridge` at the frame its body fit gives. The `IBear` margin, elbow and recourse part is still to do. |
| Two-foot push (#4986), `f1c0a98020` unverified | interface `IAutoMovieMotionHumanFlight.ts` (`velocity` doc); motions `authoring/AutoMovieMotionHumanFlight.ts`, `internal/jump/prepareHumanFlightTakeoff.ts`, `AutoMovieMotionHumanFlight.test.ts` (scenario 4) | A two-foot push with a level component releases the hips ahead of the still feet by the least course (`v·T/2.5`), within the legs' span. |
| Swing release (#5000), `e9da469799` unverified | motions `internal/walk-step-schedule/prepareHumanWalkFootTracks.ts` | The push rocker's velocity key is the secant; the swing leaves with the rocker ankle's velocity over `WALK_TICK`; the sample-time `reachable()` clamp is removed. |
| Entrained walk (Meeting mixed rig), `2ebe87a200` unverified; it also carries the guard step's `length` doc | interface `IAutoMovieMotionHumanStep.ts` (`IMeasureLocomote.entrain`), `IAutoMovieMotionHumanMeeting.ts` (doc); motions `internal/walk-footprints/planHumanWalk.ts` and test, new `plan-human-walk/{IHumanWalkTiming,entrainedTiming,ownTiming}.ts` and `entrainedTiming.test.ts`, `internal/step-authoring/prepare-step-locomotion/{admitOptions,prepare}.ts`, `authoring/AutoMovieMotionHumanStep.ts` (doc), `prepared-tracks/prepare-human-meeting-link-pair/prepareIndependentWalk.ts` (fix text), `AutoMovieMotionHumanMeeting.test.ts` | A rest-to-rest walk keeps a partner walk's step times (Zivotofsky and Hausdorff 2007); other routes refuse `entrain`. |
| Guard step bound (motion-combat's dodge request, #4941), `51d5a7898f` unverified | interface `IAutoMovieMotionHumanStep.ts` (`length` doc); motions `authoring/AutoMovieMotionHumanGuard.ts` (doc), `internal/guard-footwork/prepareHumanGuardStep.ts`, new `prepareHumanGuardStep.test.ts` | A step length is bounded by `LONGEST × hipHeight − stance length` (Perry and Burnfield), so `dodge`'s 0.3 m step admits. |
| Kneel with a held hand (#4987 part 2), `867385c091` unverified | motions `internal/floor-support/kneeling/planKneel.ts` and test | Only a free hand rests on the thigh; a held hand keeps its prop. |
| Flinch (request 505), `585b2f52ed` unverified | motions `internal/human-reaction/contact-response/flinch.ts`; interface `IAutoMovieMotionHumanFlinch.ts` (doc) | Only free hands cover; a `borne` cut row. Still refused with a held prop because of [F1](#f1-entered-base-drives-a-held-hand). The facade and test hunk in `reaction/` is motion-combat's ([below](#reaction-hunk-for-motion-combat)). |
| Swim ends immersed (request 504, #4919), `b309446494` unverified | motions `internal/surface-swim/prepareSurfaceSwim.ts` and test | The swim's base is `{ kind: "immersed" }`. |
| Defence start (request 491, #4994), `45a3e73a9c` unverified; it also carries #4878's strike doc in `IAutoMovieMotionHumanWeapon.ts` | interface `IAutoMovieMotionHumanWeapon.ts` (`IDefend.earliest`), `IAutoMovieMotionHumanDefenceOutcome.ts` (`earliest`, `start` doc); motions `authoring/AutoMovieMotionHumanWeapon.ts` (doc), `internal/weapon/weaponDefend.ts`, `internal/weapon-defence/humanWeaponDefenceDecide.ts` and test | A defender busy until `earliest` starts no earlier, so it defends late or fails; a forced outcome it cannot reach refuses. |
| Extension record (#4878), `960619f03b` unverified | interface `IAutoMovieMotionHumanWeapon.ts`, `IAutoMovieMotionHumanWeaponExtend.ts` (docs); motions `internal/weapon/weaponStrike.ts` and test, `AutoMovieMotionHumanWeapon.test.ts` | An `extend` offers the limb and records the strike as a `stop` does; the Weapon test's feint assertion is positive (limb offered, no record). |
| Lean with planted feet (#4997), `f851e172c2` unverified | motions new `internal/trunk-authoring/prepareHumanTrunkHeldPlants.ts`, `prepareAuthoredHumanTrunkLean.ts`, `internal/trunk-crouch/prepareAuthoredHumanTrunkCrouch.ts`, `AutoMovieMotionHumanTrunk.test.ts` (scenario 9) | A stated lean or crouch publishes the stand's foot plants (rolled when the heel lifts), so `leanOn` keeps its feet bearing. |
| Crouch ascent (motion-everyday 09:50, part 2), `472e0dfcd3` unverified | motions `internal/trunk-crouch/prepareHumanTrunkCrouchBend.ts` and test | The ascent mirrors the descent: ankle and pelvis keep their peak until the fall's last share. |
| Arm grid guard (#5017), `04d1dd7df7` unverified | motions `internal/arm-trajectory/readHumanArmFrameGrid.ts` and test | Removes the non-finite-instant guard (runtime type validation). Land only with the pacer fix ([talking-hands](#talking-hands-far-span-5017)); alone it lets the far span through again. |
| Tests reading the plan's own draws (#4875), `2d4f7ad43c` unverified | motions `AutoMovieMotionHuman{Base,Intercept,Repeat,Reach}.test.ts`, `locomotion/AutoMovieMotionHumanGait.test.ts` | Base swim reads `swim.crawl.period`, `swim.tread.period` and `strokeLength`; Intercept reads `catch.giveTime`; Repeat's stroke is a sine about the joined contact; Reach finds the wind-up key by its second; Gait compares the pelvis with `to` (contract of `c26e858d7f`). |

Files in motion-core's folders that are not motion-core's: `touch/AutoMovieMotionHumanTouch.ts`, `touch/index.ts`, `touch/AutoMovieMotionHumanSocial*`, `touch/AutoMovieMotionHumanTouchEmblem.test.ts`, `internal/touch-contact/touchSignOfCross.ts` (motion-everyday); `internal/carrying/carryingTurn.ts`, `internal/dance-choreography/prepareDanceTurn.ts` (peers); `internal/ball-delivery/*`, `interface/motion/IAutoMovieMotionHumanForehand.ts`, `IAutoMovieMotionHumanThrowObjectParams.ts`, `IAutoMovieMotionHumanLexiconPrecisionSportParams.ts`, `IAutoMovieMotionHumanAthletics.ts` and the `index.ts` export (motion-combat); engine `sound*` and `test/engine/audio` (render-perf).

## Findings

### Court arrival, 45.8 mm (motion-combat's request)

The walk does what its contract says; the test reads the wrong point. All three facing cases of "Verify the defender's placed walk" route to `planHumanWalk`: `stepPrepareWalk` turns `facing.toward` into a `world` facing, and `prepare-step-locomotion/prepare.ts:64-92` returns the rest-to-rest walk for `ordinary` or `fixedWalk`. `planHumanWalk` stops the pelvis over `to`, the root behind it by the pelvis's rest offset (`c26e858d7f`). The Court test reads `arrival.root`. CI gives the same 45.8 mm for both suites: Gait's HEAD assertion, which read the root, missed by 0.04583 m (48452217814), and Court's toward case by 0.045827 m (48440032146, 48455450282). That is m-average's horizontal hips rest offset. The loop stops at its first case, so motion-combat's claim that `yaw` and the travel heading pass is unverified. Reply: compare the hips' floor point with `to`, as the uncommitted Gait test does.

Open: the gait-clock route (`manner`, `cadence`, `station`, unsteady or tempo) goes through `planWalkSteps`. There the path runs from the feet's midpoint `S` to `to`, the closing pair lies about the path end and `prepareWalkRoot` subtracts the rest feet midpoint, so that route stops the feet's midpoint on `to`. Court's `speedFit` expects that datum (`route − rest feet midpoint`). One contract would shift the staged path end to `to + R(ending)·(feetMid − hips)` (horizontal rest offsets), with `ending` read from the unshifted way. `planWalkSteps`'s in-place test also compares `to` with the root datum (`leftFloor`, `rightFloor`), so the datums already mix inside that function.

### F1: entered base drives a held hand

`Base.entered(context, { phases })` holds every entry joint (`prepareEnteredPose`), including a holding hand's arm and digits. `humanMotionDrives` is then true, and custody `hold()` refuses every action built on it while the performer holds a prop: about 45 callers (flinch, give, collapse, apparel, everyday, expressive). Same class: `give.ts:96`, `balanceRecovery.ts:47`, `collapse.ts:101`. Fix: `prepareEnteredBase` always leaves held hands (arm, hand joints, hand supports) to custody, and `IEntered.heldHands` is removed. Its callers are `baseDip.ts:25`, `baseFootwork.ts:23`, `prepareDrawFromCarrier.ts:67`, `preparePickUp.ts:237`, `sceneResponseLook.ts:39`, `sceneResponseStill.ts:41`, touch `act.ts:490` and `gripped.ts:49`, plus `IAutoMovieMotionHumanBase.ts:116-117` and the doc at `AutoMovieMotionHumanBase.ts:209-218`. `entry-support/prepareEnteredBase.test.ts:57` pins the old default (`7288a717cf`, no reason given) and is replaced. The custody overlay (`carry-human-holds/overlays.ts:52`) writes the held arm when the motion does not drive it.

### Sword cuts past the arm (StageBlade, Fencing, Melee)

`prepareStrikingChosenRoll` via `humanSwordLandingFrame` judges only the fit miss and tries `LEANS` [0.35, 0.7, 0.1, 1] in order, so it takes lean 0.35. The blade then lies about 19 degrees off the shoulder-target line and the wrist sits at `sqrt(D² + L² − 2DL cos a)`, about 0.63 m; `prepareReachableStrikingRoll` refuses past `upperArm + forearm` (0.569 m). Two rules judge one frame. Fix: the chooser rejects a frame whose wrist lies past the arm, read by one extracted reader (`prepareStrikingWristReach`). `humanSwordAim.within()` admits `D² + L² − 2DL cos a ≤ (REACH·arm)²` with the stroke's least blade angle, so the advance and the landing agree. Then remove the two `Skipped until #4994` sites in `AutoMovieMotionHumanWeaponStageBlade.test.ts`. The hanging guard's `prepareHumanArmSeedHold` refusal (222.8 mm at 0.552 s) is the arm planner's (#4978).

### Hip regression after #4369 (`e6dc51b9db`)

`twistFlexed` only widens admission (clamp, projection, scan, swivel interval at the highest ceiling, `min(58.9, twist.max)`). The ankle-cross fit is monotone in admission, so its new refusal must come from a changed entry: upstream seated and leg fits now choose external rotation past 45 degrees. The same mechanism likely explains `prepareMountHang`, the `prepareFitHumanLimb` branch and StrikeKick `keys[2]`. The box (`prepareChart`, `prepareBoxRefusedArcs`) treats coupled ceilings at their highest; only the swing cone is refined piecewise. Candidate fix: refine coupled ceilings piecewise like the cone. Unverified: needs the entry hip angles from the round's runs.

### Talking-hands far span (#5017)

The pacer (`preparePaceHumanMotion`) steps the tempo by a secant `tempo + (needs − had)/slope`. Gesture strokes are pinned to speech, so `had` barely grows with tempo, the slope is tiny and the tempo becomes huge; the arm grid then spans an astronomical time. Candidate: a group whose span grows less than proportionally cannot be met by stretching and refuses with its total. Unverified: needs the pacer's numbers from a talking-hands run.

### Headbutt (StageFight)

`headed.ts` reaches through `Trunk.lean` (hip hinge only). A target inside the forehead's circle about the hip axis stays 0.04 to 0.09 m short. Design: in `prepareHumanTrunkWithinReach`'s per-key fit, solve hinge plus neck flexion in closed form. In the plane square to the hip axis, take `H` (hip), `N` (neck), `F` (forehead), `L1 = |N − H|`, `L2 = |F − N|`, `D = |T − H|`. Then `γ* = acos((L1² + L2² − D²)/(2·L1·L2))` and `φ = max(0, γ0 − γ*)` goes to `rightHumanHeadPlacement`, within the neck limits. This applies only when the hinge alone falls short.

### Declared flights (#4885)

In `prepareHumanKeyedSupport.ts`:

1. Map each flight to film seconds. Refuse `flights[i]` when start ≥ end, when flights overlap, when a contact bears inside a flight, or when no contact ends at its start or starts at its end.
2. The gap check skips flight intervals, and swings inside a flight are dropped. A `stop` key inside a flight refuses.
3. Keys inside a flight skip fit and balance, and their posture is the stated one. The root follows the arc `p(τ) = p_s + c·τ + UP·g/2·τ(T−τ)`, with `c = (p_e − p_s)/T` and `g = AutoMovieEngineGravity.STANDARD`.
4. Root position keys are `velocity` keys: `v(0)` at take-off, `v(T)` at landing and `v(τ)` inside. Add a root-only apex key at `τ* = T/2 + (y_e − y_s)/(gT)` when it falls inside, so each segment stays monotone, as `AutoMovieEngineMotionKeyCurve`'s velocity keys require; rotation keys stay `pass`.
5. Translate a key-curve `velocity` refusal into `flights[i]` ("the push is too short for its launch speed").

Test: a hop of 0.18 s apexes `g·T²/8` (0.0397 m) above the chord. motion-everyday then declares the jumping jack's flights, which fixes three `prepareStandingExercise` tests.

### Terrain.support (motion-everyday's mat requests)

- (a) Lying stance: an unaimed contact gets no height row, and the back's bearing pattern `/^(hips|spine|chest)$/` is met by the hips already on the floor. The upper back stays 0.49 m up, and `prepareSupportKeySolved.ts:256` skips its miss. Fix: an unaimed contact binds its region point to the floor (`axes ['y']`) and is judged like any other.
- (b) Bearing contacts are not held between a stepping foot's keys (push-up step-in slip 59 mm, hand lift 40 mm).
- (c) Several feet stepped in one stance hop. Step them one after another inside the move.
- (d) #4925 edge contact: `ITargetGoalNormal.mode` `parallel` or `square`, and `ISupportContact.edge`.

### Base.support rebuild (#4993)

- Register the root by translation (mean settled contact points to mean targets) for every base. Delete `PlaceSeed`, `GripCentre` and `OpeningGripCentre`.
- Read contact polygons from the contact bones' collider cores (`preparePhysicalShapeGjkSolid` at `segment.neutral`), keeping points within `HUMANOID_SKIN_GIVE` of the lowest. The fit balance rows and the refusal share that one reader.
- Close every fixed hand or foot contact with `prepareHumanLimbTrack`.
- Callers: `prepareAuthoredBalanceWalk`, `ledgeHang`, `ledgeShimmy`, `prepareStandingExercise`, `prepareStandingWorkout`.

### Other designs, by reading only

| Item | Design |
| --- | --- |
| #5001 | Solve `g(T) = T − base − excess(T)/(2n) = 0` (increasing, `g(base) ≤ 0`) with `AutoMovieEngineMath.bracketedCrossing` by doublings from `base`; drop `WALK_PACE_PASSES`. Tests: `prepareWalkPace`, `fitWalkPace(.Travelled)`, `prepareWalkPaced`. |
| #4904 | Hold the handshake at the mean band `h0`, unless that lifts either upper arm past the RULA 45 degree band (`human-clasp/BANDS.ts`). Then use the lower `h*` where each arm meets it (two-link elevation, `bracketedCrossing` each). Test: m-tall with f-small, both upper arms ≤ 45 degrees. |
| #4975 | `Step.approach` `at: "reach"`: the gap is the sagittal reach from the chest front to a palm at the point's height with `reach.margin`'s elbow bend (generalise `humanGapHandingReach`). |
| #5004 `IBear` | `margin`, `elbow` and `recourse` pass to `Reach.arm` for a hand or held effector; refuse them on other effectors. |
| Held-prop legacy | `IAutoMovieMotionHumanHandToFace` has no family folder, so it is motion-core's. Drop the legacy task and hold-range types and the untagged branches of `admitTask` and `admitHold`. |
| #4882 readers (tests-ci) | `AutoMovieMotionHumanVerdicts.prepareTangle(body)`, `.partner(motion, one, other, rate = 24)`, `AutoMovieMotionHumanFoot.BEARING`, each tested in its facade's test. The gallery calls them at `checkTourists:86`, `checkVehicleScenes:180,258,279`, `checkFarewellScene:161` and `checkEverydayScenes:244`. |
| Body-fit bone sets (478) | `bearing` and `BalanceParts.parts` become bone sets instead of `RegExp`, with the legacy RegExp variant dropped. Internals: `prepareHumanFloorReading.ts:52-76`, `prepareHumanBodyFitMerit.ts:67-71`, `prepareHumanBodyFitFit.ts:137`, `prepareRaisedKneeSupport.ts:32`, `preparePairedFloorSupport.ts:39,148`, `ISupportContactForm.ts:22`. motion-combat's `sprintStartSetFit.ts:81-90` switches in the same push. |
| #5028 vegetation (459) | `prepareWorldHinge.ts:24-27` reads the branch along link +Y, but the engine lowers every hinge about +Y and archetypes put +X along the part. Read +X and fix the docs in `AutoMovieMotionProp.ts:444-511`. Rotate the test fixture by 90 degrees so every expected number holds. Drive `vegetationPose` on `fromModel(flower)` in `entityArchetypePairing.test.ts:314-356`. |
| #5028 chain (458) | `AutoMovieEngineMotionChain.hinges({ rig, links, wave })` gives `travels(t)` and `root(t)` with `θ_i = Δψ_i·sign(a_i · c_i⁻¹n)`. Refuse an off-axis hinge, link spacing off `wave.links`, and peristaltic waves. Facades: `AutoMovieMotionFish.bodyTailPose`, `AutoMovieMotionSnake.serpentinePose`. |
| #5050 part skins (490) | `IAutoMovieMeshSkin.bind?: "skeleton" \| "parts"`. A part skin's joints name sibling part ids, and its inverse bind is derived from the parts' rest. Public `AutoMovieEngineSkinning.preparePartSkinMeshInto(mesh, rest)` with `joint = posed ∘ rest⁻¹`, sharing the blend loop. |
| #5031 rings | F1 neck centred forward, F2 cranium ellipsoid, F3 crotch-narrow pelvis bottom, F5 taper from the resolver's own radii. F4 (+1 trapezius ring) and F6 (+1 bevel ring per hinge end) change the segment count, which `packages/human/AGENTS.md` refers to the user (order 3). Per-bone tapes need Human (off-limits). |
| #5059 propeller | `IFlight` and `IAlong` gain `propeller?: Link` (continuous joint, validated like `autorotate.ts:16-30`); travel rate is `6·rpm` deg/s. Settings from the Cessna 172S POH (befa.org copy): take-off and climb 2350 (static full throttle 2300 to 2400), cruise 2550 (fig. 5-8, about 75 %), idle 600. Smoothstep ramps of `THROTTLE` = 3 s (FAA-H-8083-3C ch. 6 "smoothly and continuously"; AOPA "two to four seconds", page text unverified); travel is the closed-form integral. |
| 482 stagger | New `internal/human-reaction/balance/prepareStagger.ts`: `staggerRecovery`, and a null recovery refuses `speed` up to the fastest caught speed (`bracketedCrossing`). |
| 494 box tolerance | `prepareHumanTrunkPoseHingeRanges` and `Reach.prepareMeasure` judge the box point nearest the limb root (clamp in the target frame). |
| 496 level travel | `readHumanGuardAdvance`: `d = (v·h) ∓ sqrt((v·h)² − \|v\|² + L²)`, least `\|d\|`; refuse when the discriminant is negative. `IStrike.shift?` makes `weaponStrike` travel the root like `reachLeg`. |
| 497 guard stance | Read planted feet only. With one planted foot: lead is the lifted side, length 0, line the heading. `Foot.pivot` admits an entry on the ball. |
| 498 feint | `pulled = extended \|\| feint`. Read the tolerance when `slack > 0 \|\| pulled`, and compute the `short` pullback when pulled. The arrest's girth capsules wait for capture evidence. |
| 511 strike alignment | `align: "contact"` on `weaponStrike`'s goal (`:351`) and the `extended` probe (`:316`). |
| 517 surfacePatch owner | `prepareHumanKeyedSupportContactOwner` follows `surfacePatch.of` when it is a frame target; a person centre maps to that person's region. |
| 518 leg parts | `IAutoMovieMotionHumanSupport.Part` gains `leftLeg` and `rightLeg` through `prepareTrunk(calf regions, leg bones)`, and every `Part` switch is updated. |
| 519 kneel | Build the kneel transition's phases from the plan's events (`prepareKneelTransitionPart.ts` publishes one fixed phase and no events). Place `prayer`: palms together at the midline (Yoga Journal "salutation seal"; Kaiser Permanente prayer stretch). |
| #4977 seatOff 0 (486) | `admitSeatTransitionTimes(..., lead)`: a scoot admits `first = 0`, and `prepareSeatTransitionPart` omits the start key then. |
| #4914 tiptoe | `IAutoMovieMotionHumanWalkParams.contact?: "heel" \| "forefoot"`, built with #5003's heel roll about the ball (`prepareHumanFootwork.ts:564-720` starts each swing flat). Source: Frontiers Bioeng 2022, doi:10.3389/fbioe.2022.810560. |
| #4896 | The predecessor's patch is in the issue comment. Remaining: route `internal/push-pull/pushPull.ts` (drag to `Custody.push` direction `drag`, `moves: false` to `Custody.press`). |
| #3530 | `REACH` is one 130 degree radius. The measured sinus cone (Engin and Chen 1986) needs a directional boundary in the interface; tie it to #4978. |
| Knights (#5017, 453) | `preparePaceHumanMotion` reruns `prepare` per tempo. Cache per-ratio arm solutions when only the clock changes; needs a profile first. |

Dead ends: the r4 diagnostic Vitest files and configs (Court datum, talking-hands pacing, walk in place, step turn, compose, a 45 degree hip mock) were deleted unrun at about 12:54 under the no-scratch-script rule. The Court datum was settled from CI numbers and code instead.

## Accepted issues

| Issue | State | Next step | Blocked by |
| --- | --- | --- | --- |
| #3530 | open | measured cone with #4978 | #4978 |
| #4369 | closed by `e6dc51b9db`; leg refusals since | piecewise coupled ceilings ([above](#hip-regression-after-4369-e6dc51b9db)) | entry hip angles from a run |
| #4865, #4875 | machinery landed; families apply | guard, `Base.climb` and `Base.swim` draw nothing (motion-combat 12:01); `operate` is motion-core's | none |
| #4867, #4970, #4973, #4979, #5012 | open | after #4978 | #4978 |
| #4873 | open, not researched in r4 | read the handling grasp's attitude tolerance | none |
| #4878 | readers landed (`5e3245bbb4`); extend record uncommitted | verify, commit, then `node:capture --case striking-air --verdicts` | slot |
| #4892 | open | three own-body primitives (press limb, hand grasps own ankle on one foot, sole on calf) | none |
| #4896 | patch in issue comment | route `pushPull` | none |
| #4900 | open | performance-level mutual planning | design |
| #4904 | designed | implement | none |
| #4911 | open, not researched in r4 | gesture vocabulary spread | #4875 |
| #4971 | closed by `8e799e6ca2` | none | none |
| #4978 | prototype in the issue comment (466 lines) with four blockers: via keys, disc candidates and swivel admission, hold-window forearm clearance, TOPP-RA pace | design the blockers | none |
| #4987 | part 1 landed (`8e799e6ca2`); part 2 uncommitted (`planKneel`) | verify, commit | none |
| #4993 | designed | implement | none |
| #4996 | open, not researched in r4 | `Step.over` on 7 of 14 sweep bodies | none |
| #4997 | uncommitted | verify, commit | none |
| #5000 | uncommitted | verify, commit | none |
| #5001 | designed | implement | none |
| #5003 | heel roll designed | implement with #4914 | none |
| #5018 | open: stand foot slip 7.6 mm, loose 56.3 mm at 1.13 s | needs the e2e compose numbers | e2e run |
| #5031 | designed (F1, F2, F3, F5) | implement; F4 and F6 need the user's decision | user order 3 |
| #4861 | open: `planned:` refusals (`stepOver`, seats) | after #4996 and the seat refusals | #4996 |
| #5059 | designed with sources | implement | none |

## Cross-owner requests to motion-core

Every request line addressed to motion-core in the dossier is still open. r4 serviced only triage-wiki's two lines (machine-path links, #4865) with `5fc163f758`, and deleted them in an uncommitted dossier edit. Bare numbers such as 478 or 511 are those lines' numbers in the dossier at the 12:18 read; lines have shifted since, so find a request by its subject. Each has a design above or a row here:

- motion-combat: Court datum (reply above); guard step bound (uncommitted); headbutt; sword landing chooser; 482 stagger; 491 defence start (uncommitted); 494; 496; 497; 498; 505 flinch (uncommitted, needs F1); 510 `Custody.launch` attitude and implement point (not designed); 511; bone sets 478 and 480; #5057 sex (uncommitted); #4986 (uncommitted); #5004 `IBear`.
- motion-everyday: Terrain.support (a) to (d); #4885 flights; #4977 scoot (uncommitted, plus seatOff 0); #4984 (uncommitted, verified); 504 swim (uncommitted); 517; 518; 519; #4997 and the crouch ascent (uncommitted); #5003 dance step.
- motion-visual: #5028 vegetation and chain; #5059; #5031.
- render-perf: #5050 part skins. After its #5042 step 1, delete the reader-less `packages/engine/src/internal/test/engine/productionSoundTimeline.ts` and `productionSoundDigest.ts` (`Refs #5042`; 12:54 line). Rewrite [`optimization/rebaseline.md`](../optimization/rebaseline.md) lines 54 to 56 from `performance/render-findings.md` and `render-gpu-inventory.md` (12:54 line). F2's sync cost has a measured cause and developed fixes. F1's delta stays unmeasured, and F5 is decided by render's contract. GPU inventory row 3 is applied (−31 %) and row 12 is rejected.
- tests-ci, 13:00: delete the duplicate `humanFixtureBody` import at line 98 of `body/AutoMovieMotionHumanBody.test.ts`. It went into `c8dbf8edfe` as found, because the stop order forbade edits. `test-build` refuses it, so fix it first on the next device.
- tests-ci: #4882 readers (476, 457); Reach "hand and held-prop reaches" 114 to 177 s (profile planned, not run); talking-hands (452, 455); knights (453); `assertTakeClean` (454: delete it when its last caller goes); the 10 `Skipped until #4994` sites (`AutoMovieMotionHumanPhases.test.ts`, `internal/tasks/wipe.test.ts`, WeaponStageBlade ×2 are motion-core's).
- scaffold-cli: #5036 step 3 (uncommitted); #5022 `?? []` after their `Close #5022`.
- `HUMAN_STYLE_MANNER.ts:74` `throwObject: []` (507): add the exact row.
- #4917 `carryHang` publication: the lead decides.

## Next round

No round ran in r4. Before the batch, delete the duplicate import above, and drop the `?? []` in `materializeCompiledInstanceSetInventory.ts:14`, which `e5044161e3` made redundant. The batch, under one machine-lock slot, from each package with `pnpm test`:

- motions (`src/`): `authoring/AutoMovieMotionHuman{Weapon,Flight,Intercept,Meeting,Reach,Repeat,Step,Trunk,Base,WeaponStageBlade}.test.ts`, `internal/weapon/weaponStrike.test.ts`, `internal/arm-pose-planning/prepareFitHumanLimb.test.ts`, `internal/arm-trajectory/readHumanArmFrameGrid.test.ts`, `internal/rider-placement/mount-transfers/prepareMountHang.test.ts`, `internal/surface-swim/prepareSurfaceSwim.test.ts`, `internal/trunk-crouch/prepareHumanTrunkCrouchBend.test.ts`, `internal/walk-footprints/planHumanWalk.test.ts`, `internal/walk-footprints/plan-human-walk/entrainedTiming.test.ts`, `internal/walk-step-schedule/prepareHumanWalkFootTracks.test.ts`, `internal/weapon-defence/humanWeaponDefenceDecide.test.ts`, `internal/floor-support/kneeling/planKneel.test.ts`, `internal/bearing/bearingBear.test.ts`, `internal/guard-footwork/prepareHumanGuardStep.test.ts`, `internal/base/baseMeasureScoot.test.ts`, `internal/seated-ankle-cross/crossAnkleEntry.test.ts`, `internal/seated-transitions/seatedTransitionsCrossAnkleOverKnee.test.ts`, `body/AutoMovieMotionHumanBody.test.ts`, `everyday/AutoMovieMotionHumanSeatedTransitions.test.ts`, `locomotion/AutoMovieMotionHumanGait.test.ts`, `touch/AutoMovieMotionHumanTouch.test.ts`; read-only at HEAD: `sport/AutoMovieMotionHumanCourt.test.ts`, `striking/AutoMovieMotionHumanStrikeKick.test.ts`, `reaction/AutoMovieMotionHumanReaction.test.ts`.
- engine (`src/`): `subject/AutoMovieEngineSubjectGroup.test.ts`, `render/AutoMovieEngineRenderTarget.test.ts`, `internal/soft-body-wearable/{read,select}ProductionLiveWearableSoftBodies.test.ts`, `soft/softBodyLiveWearable.test.ts`, `populationRuntime/AutoMovieEnginePopulationRuntime.test.ts`, `internal/physical-playback/{prepareCompletedPhysicalOwnership,prepareCompletedPhysicalPlaybackBreaks,prepareLivePhysicalPlaybackBreaks,prepareSamplePhysicalOwnership}.test.ts`.
- One `--pool=forks` run of Reach "Exercise hand and held-prop" with `--cpu-prof`.

Then group the failures by cause, develop the plan in one pass and verify it in one batch:

- A: F1 and the flinch.
- B: walk (#5001, Court's staged datum, walk in place, step turn).
- C: support (#4885, Terrain.support, #4993, 517, #4977, bone sets).
- D: arm and strike (sword chooser, 511, 498, 496, headbutt, #4904, #4975, #5004, 494).
- E: entity and engine (#5059, #5028, #5050, #5031, #4882, `throwObject`, held-prop legacy).
- F: 482, 519, 518.

## Reaction hunk for motion-combat

Reverted from `reaction/` at 11:27 (motion-combat's folder); to land through a Cross-owner request after F1. Test `AutoMovieMotionHumanReaction.test.ts`, flinch scenarios 4 and 5:

```ts
// A hand holding a sword keeps its grip: only the free hand covers.
const sword: IAutoMovieMotionHumanProp = {
  subject: "sword",
  frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  points: {},
};
const armed: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanReaction.flinch(
  motionActionContext(body, { target: at, intensity: 1 }, {
    props: [source, sword],
    holds: { right: "sword" },
  }),
);
assert.ok(humanMotionDrives(armed, "left") && humanMotionDrives(full, "left"), "the free hand covers");
assert.ok(humanMotionDrives(full, "right"), "a free right hand covers too");
assert.ok(!humanMotionDrives(armed, "right"), "the sword hand keeps its grip");
assert.deepEqual(full.interrupts.borne?.[0]?.window, { start: 0, end: 1 }, "being borne off cuts the flinch at any time");
```

It imports `humanMotionDrives` from `../internal/held-stroke/humanMotionDrives`. The facade doc of `AutoMovieMotionHumanReaction.flinch` changes "both fists close" to "each free hand closes into a fist with its palm before the face, a hand that holds a prop keeping its grip", and adds "being borne off may cut it at any time". At 11:2x this scenario failed on HEAD's base: the armed flinch still drove the right arm and fingers (F1).

## Warnings received and corrections

- Auditor FINAL WARNING, 11:23: no edit in scope until the whole round has run, and one batch under one slot. The reaction hunk was reverted at 11:27, and no source has been edited since.
- Auditor, 12:03:46: no sleep, polling or shell programs over repository files. Since then only Read, Grep, Glob, git and repository scripts are used.
- User-approved memory rule, 12:40: no scratch scripts, even in the scratchpad. The diagnostic files and the round script were deleted at about 12:54.
- Order 6: no local type check was run in r4.
- Ledger stamps written ahead of the clock were corrected to true times. The clock is now read before each stamp.
