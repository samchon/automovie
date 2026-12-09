# Combat scope (motion-combat)

Owner: motion-combat. Paths: `packages/motions/src/{sport,play,grappling,striking,firearm,percussion,reaction,airborne,climbing}/**`, the 33 internal folders the dossier's routing section lists for motion-combat, and the `IAutoMovieMotionHuman<Family>*` interface files of those families.

Not mine, composed only: `internal/human-reaction` (give, flinch, stagger, knockdown), `internal/weapon*` (stageBlade, strike, offer), `internal/touch-contact`, `authoring/**`. Defects found there go to their owners as cross-owner requests.

## Working method

The user ordered batched rounds: research the whole scope, develop it, push once, and let CI verify. No per-template local capture runs. Visual verification runs as consolidated capture batches (CI job requested from tests-ci, or one local batch per round under a machine-lock slot).

## Round 1 (2026-12-09): stage-fight vocabulary

Issues: #4936, #4937, #4938, #4940, #4941. The interface lexicon (`IAutoMovieMotionHumanLexiconStageFightParams`) already states each command as a row of a shipped law; the gallery scenes call them with exactly those contracts.

| Command | Row of | Fixed | Variation |
| --- | --- | --- | --- |
| slap | `Touch.touch` | palm, tap, 1, across | seeded strike site in the region radius (`Variation.strike`), transport timing by skill |
| backhand | `Touch.touch` | handBack, tap, 1, across | same |
| stageSlap | `Touch.touch` | palm, tap, 1, across, clear | same; `clear` waits for a Defaults key (request to motion-core) |
| poke | `Touch.touch` | forefinger, tap | same |
| shove | `Touch.touch` | palm, press, 1 | same |
| grab, hairPull | `Touch.touch` | palm, squeeze, 1, hold `clinch.hold` | same |
| choke, struggle | `Touch.touch` | palm, squeeze, 1, hold `clinch.hold`, two hands | same |
| headlock | `Grappling.clinch` | plum | clinch's own skill timing |
| slapped | `give` | head, away | give's provisional ranges |
| grabbed | `give` | trunk, toward | same |
| pushed | `give` | trunk, away | same |
| leanBack | `give` | trunk, away | same |
| startle | `Reaction.flinch` | intensity 1 | flinch's own |
| wince | `Reaction.flinch` | intensity from the manner | flinch's own |
| duck | `Everyday.crouch` | partial | crouch's own |
| dodge | `Strike.step` | right, 1 step | step's own |

Waiting:

- shoved (#4940): no public stagger template; the stagger law exists only inside `preparePerturb`. Needs the law published as a prepared template that refuses an uncaught push with the fastest caught speed.
- diveForCover (#4941): a prone `lieDown` is a slow get-down, not a dive. The internal `body-kinematics/dive/plan.ts` covers only a side dive and a slide, computes its own motion and has no public entry.
- clubSwing (#4939): not started.

## Landed in b576fa3c61 (2026-12-09)

- `striking/AutoMovieMotionHumanStageFight.ts` (new) and its test: slap, backhand, poke, shove.
- `grappling/AutoMovieMotionHumanGrappling.ts` and test: headlock, grab, choke, hairPull.
- `reaction/AutoMovieMotionHumanReaction.ts` and test: give, slapped, grabbed, pushed, leanBack, struggle, startle, wince, dodge.
- `striking/AutoMovieMotionHumanStrikeKick.test.ts`: unskipped (#4994). Kind `none` asserts `extended`, and #4880's accuracy outcomes are asserted (`passed` for miss, `contact` for graze and hit).
- `striking/AutoMovieMotionHumanFencing.test.ts`, `firearm/AutoMovieMotionHumanFirearm.test.ts`: unskipped so CI reports on them. Their motion comes from `Weapon.stageBlade` and the firearm law, so a failure is routed to its cause owner and the skip is restored.
- Gallery: PUBLIC_NAMES binds the 17 names, the 16 `MISSING_COMMANDS` entries are removed, and the internal `give` action is dropped. Sparring's mark is lifted; bar-fight now points to #4939 (clubSwing) and scuffle to #4936 (stageSlap).
- Closes #4937, #4938, #4880, #4908. #4936, #4940 and #4941 stay open for stageSlap, shoved, duck and diveForCover.

Type watch: no error in these files or in the gallery; the only error is render-perf's `waitDrawFence.ts`. No local vitest ran: the machine slot was held by motion-core, and CI is the verifier. CI results are still pending, and no stills of the new rows are on record yet.

## Landed in 436463f55f (round 2, 2026-12-09; closes #4939)

- `striking/AutoMovieMotionHumanMelee.ts` (new) and its test: clubSwing (#4939), clubStrike, knifeSlash, knifeBackslash, knifeStab, the weaponMelee lexicon rows of `Fencing.cut`/`thrust`. A club's `strike` affordance (bat and baton) is the tip, and the edge too unless one is authored. Without a `blade`, the bare hand mimes the stroke, as bar-fight does.
- stabOverhand waits on motion-core: the wield can't name the `reverseGrip` it is taken by (dossier request). reload stays out: the reload-drill scene uses `touch` directly, and a row that fixes the support hand would hardcode handedness.
- Gallery: PUBLIC_NAMES gains `AutoMovieMotionHumanMelee`; `clubSwing` leaves `MISSING_COMMANDS`; bar-fight now points to #4940 (shoved), with duck and diveForCover at #4941 still missing.
- `striking/AutoMovieMotionHumanStageFight.ts`: doc fixes. The namespace no longer names a stageSlap it lacks, and `shove` names `Reaction.pushed`.
- Committed through a temporary index so motion-everyday's uncommitted `sway` hunks in the shared gallery files stay out. Type watch: no error in my files or the gallery. No local vitest has run; CI is the verifier.

## Edits in progress (uncommitted, capture round; written 2026-12-09 23:36)

Pending commit (status 2026-12-10 00:56). Targeted vitest is green: Grappling, Reaction, Sport and athleticsClock at 00:10 to 00:13; StageFight, Melee, Fencing, Firearm and StrikeKick at 00:32; StageFight and Grappling again at 00:56. It waits for a completed watch pass to confirm the two fixes for the 23:55:24 pass: `planSprintStart.ts` hand plants end at `release`, and `stageFightCases.ts` imports `AutoMovieHumanoidRegion`.
- Files: `executable/cases/stageFightCases.ts`; the `stage-fight` hunks of `listMotionCaptureCases.ts` and `prepareMotionCaptureCases.ts` (the other worker's `mat` hunks landed in e206370044, so both files now hold only mine); `internal/sprint-start/athleticsClock.ts` and its test; `planSprintStart.ts`; `sport/AutoMovieMotionHumanSport.test.ts`; partner spacing 0.55 m in the Grappling and StageFight tests; `dodge` 0.15 m in the Reaction test and `SCENES_FIGHT.ts`; the `Skipped until #4994` cause comments in the StageFight, Melee, Fencing, Firearm and StrikeKick tests; `striking/AutoMovieMotionHumanStageFight.ts` and its test (dominant hand, below).
- Round 3, dominant hand (written 2026-12-10 00:56): the capture showed backhand, poke, shove and hairPull reaching with the left hand. The touch's default hand is the least-strained arm, but a fighter strikes with the strong hand. Each StageFight row now passes `AutoMovieMotionHumanDominance.hand(context, params.hand)`: the named hand, else the dominant one. The test expectations name the same hand.
- Round 3, headlock (written 2026-12-10 01:03): the capture rejected the headlock as a plum clinch, a front neck tie, while the lexicon calls it "a headlock or a choke from behind".
  - `IAutoMovieMotionHumanClinch.Grip` gains `headlock`. In `internal/clinch/headlockRegions.ts`, from behind the partner, the collar arm (named or dominant) closes its palm on the far side of the neck (`neckLeft` for a right arm), its forearm across the throat; the other palm cups `headBack` (the rear naked choke's arms).
  - The table sits in my clinch folder, not in `phase-clock/clinch/regions.ts`, which I do not own. `clinch.ts` routes `headlock` to it.
  - `Grappling.headlock` takes that grip. It does not walk the performer behind the partner; the composition stages that.
  - Tests: Grappling "locks the head from behind with the dominant arm around the neck" (both hands). The rows test stages its partner behind for the headlock.
  - Case kit: `grapplehold-headlock` stands `b` facing away, its back max(chestDepth, footLength) ahead.
  - Open: the gallery's bar-fight stages joe face to face with mac at 0.52 m, so its headlock needs joe behind mac first. The scene is refused until #4940 either way; its staging waits for the scene's next edit.
- Case kit `evade`: dodge 0.3 m → 0.15 m, the feasible length the test and bar-fight already use.

- `executable/cases/stageFightCases.ts` (new), registered as `stage-fight` and `stage-fight-sweep` in `listMotionCaptureCases.ts` and `prepareMotionCaptureCases.ts` (targeted edits; nobody else edits either file now).
  - Pair exchanges at bar-fight spacing (0.52 m): slap/slapped, backhand/slapped, poke/pushed, shove/pushed, grab/grabbed, choke/struggle, hairPull/grabbed, headlock, clubSwing, clubStrike. Each reaction is synced to its blow's `ready`.
  - `evade` plays startle, wince, leanBack and dodge alone.
  - Verdicts: foot slip and ROM for both performers. Touch rows add the effector within 10 mm of its region at `ready` and the forearm no more than 10 mm inside `b`.
- Melee is drawn bare-handed: the case kit stages no hold entering a case, so the bat and knife cells are missing with that cause.
- #4875 athletics (written 2026-12-09 23:43): `internal/sprint-start/athleticsClock.ts` and `planSprintStart.ts`.
  - The hands left the track exactly at the gun: a 0 ms reaction, a false start by World Athletics' 0.1 s rule.
  - Now the runner answers the gun after `AutoMovieMotionHumanVariation.reaction` (heard, stimulus `gun`), drawn once in the planner and reported in `variations`. The reaction keeps its seconds under tempo.
  - New event `release`. `rearBlockOff` and `blockExit` follow from it, and the planner reads `rearBlockOff` from the clock instead of recomputing it.
  - Tests: `athleticsClock.test.ts` (reaction argument and `release`), and `sport/AutoMovieMotionHumanSport.test.ts` "athletics variation" (replay, seed, novice crouch spread above elite).
- #4875 knee (withdrawn 2026-12-10 00:15): the acceptance test refused at every fixture tried with `keys[1].goal: no elbow or knee placement of the rightLeg lays its end on the goal`.
  - Fixtures tried: a partner's abdomen at 0.45 and 0.55 m, and a world point (-0.09, 0.77, 0.40) inside the thigh's reach from a quiet stand.
  - The goal carries a rotation from `Frame.of(target, facing: "entry")` in `prepareHumanStrikeKnee`. Whether that frame or `Reach.strike`'s knee placement is the cause is unresolved; round 3 investigates.
  - The test is out of the working tree; the knee's draws themselves are in the code.
- Plan: one batch under a machine-lock slot. One vitest over StageFight, Melee, Grappling, Reaction, StrikeKick, Fencing and Firearm, plus Strike, Sport and athleticsClock, then `node:capture --case stage-fight,athletics --verdicts --views`. Stills are read and judged here.

## Capture round 2026-12-10 (verdicts written 00:31)

Run: `node:capture --case stage-fight,athletics --verdicts`, then a draw of the playable cases. The draw used `CHROME_PATH` set to the local Playwright `chromium-1234`, because the CLI's `chromium_headless_shell-1234` is not installed. Stills are in `packages/motions/media/capture/<case>/`: m-average, four ortho views, every 0.1 s plus `ready`.

| Case | Planned | Verdict | Finding |
| --- | --- | --- | --- |
| stagefight-slap | refused | — | arm planner: the hand through the partner's neck, 26.7 mm, at 1.392 s |
| stagefight-backhand | refused | — | left arm chosen; the hand through the partner's forearm, 22.9 mm, at 0.096 s |
| stagefight-poke | refused | — | left arm chosen; the forearm through the partner's upper arm, 33.2 mm |
| stagefight-shove | refused | — | left arm chosen; the forearm through the partner's chest, 50.3 mm, at 2.003 s |
| grapplehold-grab | plays | REJECT | 0.2 to 0.4 s: the left arm swings out sideways to near horizontal and back in, a detour around the direct forward reach; the palm 29.5 mm off at `ready` |
| grapplehold-choke | plays | REJECT | 0.2 to 0.4 s: both elbows flared out to near horizontal on the approach. At `ready` the palms wrap the sides and back of the neck (a neck hug, not a throat choke), 37.2 mm off. 2.13 s: the forearm 47.3 mm inside the partner. 2.2 s: both performers' arms sweep out to a T on release, then settle with the hands on the hips |
| grapplehold-hairPull | refused | — | left thumb through the partner's forearm, 31.3 mm |
| grapplehold-headlock | plays | REJECT (semantics) | a clean, steady plum clinch from the front with no penetration, but a plum, not a headlock (one arm around the neck, side by side). The row reuses `grip: "plum"`; a true headlock grip in `internal/clinch` (mine) is round-3 work |
| melee-clubSwing | refused | — | the staged blade's advance misses the reach by 18.7 mm |
| melee-clubStrike | refused | — | the staged cut needs 1.67 times its time |
| evade | refused | — | `wince`: flinch ramps exceed the window by 3e-17 s (floating-point bound) |
| athletics-set | plays | PASS | hands on the line, hips above the shoulders, front knee 90, rear 117, steady through the set; the drive and the new reaction are not in this case |

The detours and refusals are the arm trajectory planner's and the staged blade's (motion-core), requested in the dossier 2026-12-10. Template-side defects: the headlock semantics (round 3, `internal/clinch`) and the hand choice. The touch picks the hand on the region's side, so backhand, poke, shove and hairPull came out left-handed; the stage-fight rows should name the striking hand. That is round 3, after the planner lets them play.

## Known red in my paths (CI run 48296022789)

- `internal/martial-forms/MartialArtStancePhrase.test.ts`: arm planner refuses the left arm (spine 10.3 mm inside leftLowerArm at 0.449 s).
- `internal/martial-forms/martial-art/plan.test.ts`: chokuZuki arm trajectory "faster than the law's own pace", feasible at least 2.6 s. Cause is #4971 in motion-core's arm planner (`arm-trajectory/solver/planHumanArmTrajectory.ts` frame-grid snapping); motion-core has uncommitted edits there now. Recheck after they land.
- `sport/AutoMovieMotionHumanAquatic.test.ts`: frontCrawl duration drift.
- `sport/AutoMovieMotionHumanCourt.test.ts`: defender's placed walk misses the authored point or heading.
- `sport/AutoMovieMotionHumanThrowing.test.ts`: catch give test timeout (120 s), overarm release time drift.

Several sibling failures sit in motion-core's arm-trajectory suites (`prepareCrossing`, `prepareHumanArmTrajectoryEvaluate`, `Playback`); recheck mine after motion-core's arm round lands.

## Round 2 research

- #4871 knockdown: the law (motion-core's `human-reaction/reactionTemplates-motion/knockdown.ts`) delegates the fall to `Base.lieDown` routed sit → supine with `physical: true`. The seat miss needs a measured cause before a request.
- #4881 defend: the template ships; the remaining fooled-case failure is the feint's fist penetrating the cover's offered forearm (−14.9 mm, bound −10 mm). The offer's contact resolution is `Weapon.offer` (motion-core).
- #4880 kick accuracy: `striking-actions/kick/planKick.ts` already maps `graze`, `miss` (`STRIKING_MISS`) and an aim offset; only the test was missing.
- #4908 clinch: template, plum and collar-sleeve tests and the capture case all in the tree; nothing left in my paths.

## #4875 variation (round 3 plan, 2026-12-09)

- guard: `prepareHumanStrikeGuard` (mine) gets its shape from motion-core's `Guard.take`/`Guard.hold`, which draw nothing. Its one timing, `GUARD_FORM` = 0.6 s, cites no source. A seeded form time needs a sourced skill range (`Variation.quantity` takes an `IRange` with a source) or a Fitts-law travel (`Variation.accuracy`/`transport`) over the hands' distance to the guard, which only the primitive knows. So: a motion-core request for `Guard.take` to report or vary its hand travel, then a template-side draw.
- knee: the aim can take `Variation.strike`'s tangent offset, as StageFight's `aim` does; that is ready machinery. The timing goes through `Weapon.strike` (motion-core).
- knee: draws `kick.delivery` and `kick.recoil` (sourced, in `STRIKING_RANGES`). Round 3 (written 2026-12-10 ~01:45, uncommitted, UNVERIFIED until the batch runs): `prepareHumanStrikeKnee` keeps the `kickDelivery` draw's report entry and prepends it to `phases.uses` (the `prepareHumanStickStroke` pattern) — before, `.value` was taken and the entry dropped, so only the recoil (a ranged phase length) surfaced. The #4875 acceptance test is added to `striking/AutoMovieMotionHumanStrike.test.ts` (replay, seed dependence, novice CV 7 % against elite 2.5 % on `kick.delivery`).
- climbLadder: every motion is motion-core's `Base.climb`; requested in the dossier.
- swim: the acceptance test is added to `sport/AutoMovieMotionHumanAquatic.test.ts` on the public `surfaceInPlace` (replay, seed dependence, novice CV 6 % against elite 2 % on `swim.crawl.period`), and the frontCrawl duration red is fixed by reading the plan's reported draw instead of the nominal cadence (written ~01:15, uncommitted, UNVERIFIED).
- throw, catch: ALREADY instrumented and tested — `prepareStyledSportBallThrow` reports `spread.use`, `tilt.use`, `deliver.use`, `accurate.uses`, `shift.use` through a `reportHumanVariations` extra part, and `AutoMovieMotionHumanThrowing.test.ts` holds seed-replay and novice/elite-spread acceptance tests for the styled throw and the catch's give (lines 244-282). The CI reds there (catch-give timeout 136 s, styled display 338 ms) are performance/display defects, not missing variation machinery. Nothing to do for #4875.
- athletics: done in this batch (see edits in progress).
- martialArt: round 3 (written 2026-12-10 ~01:30-01:45, uncommitted, UNVERIFIED until the batch runs): `readMartialArtQuantity` now returns the whole `IQuantified`; `martial-art/plan.ts` reports each draw it spends (punch/taiChiPush/taiChiStep conditionally per kind — draws are keyed, so skipping an unspent kind changes nothing else — plus horseWidth/horseSink/taiChiStride in their branches), and `MartialArtStancePhrase` reports its depth and tempo. Published as `sport/AutoMovieMotionHumanMartialArt.martialArt` (`@mechanics local`), bound in `MotionInventory` under the owner map plus `karatePunches` (kind `chokuZuki` fixed) and `frontStance` — the workout template already ships a `frontStance` kind (`WORKOUT_POSE_ROWS`, zenkutsu-dachi held 3 s), so the gallery name binds `AutoMovieMotionHumanWorkout.workout` with the kind fixed; `frontStance` is out of `MISSING_COMMANDS` and the martial-forms scene's `refusedUntil` is removed (#4947). The #4875 acceptance test is in the new `sport/AutoMovieMotionHumanMartialArt.test.ts` (replay, seed dependence, novice CV 15 % against elite 6 % on `martialArt.horse.sink`) beside the plan/timing/refusal tests the issue requires.

## Process note

On 2026-12-09 a single verdict-only capture (`striking-fooled`, m-average) ran for 5 m 40 s without a machine-lock slot, before the batching order arrived. Result: fake penetration −14.9 mm into leftLowerArm at 1.227 s (bound −10 mm); defend timing reads `read` 1.178 s, `set` 1.403 s against contact 1.104 s (margin −300 ms).
