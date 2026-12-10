# Combat scope (motion-combat)

Owner: motion-combat. Paths: the combat public folders of `packages/motions/src` (`striking`, `grappling`, `firearm`, `reaction`, `sport` and the other combat families), the internal folders the dossier's routing section lists for motion-combat (`aerial`, `airborne`, `aquatic`, `aquatic-support`, `ball-delivery`, `ball-sport`, `clinch`, `court-ball`, `darts`, `firearm`, `gymnastics`, `gymnastics-wheel`, `hostage`, `ladder-tree-climb`, `ledge`, `martial-forms`, `play`, `racket-stroke`, `sports-vocabulary`, `sprint-start`, `strike`, `striking-*`, `swimming`), the sport and striking capture case files, combat and aquatic tests, and the interface family files of the striking, gymnastics and sport families.

Not mine, composed only: `internal/human-reaction` (give, flinch, stagger, knockdown), `internal/weapon*`, `internal/guard-footwork`, `internal/touch-contact`, `internal/surface-swim`, `internal/bearing`, `internal/throwing`, `authoring/**`. Defects there go to their owners as cross-owner requests.

## Handover: stopped 2026-12-10 13:00 on user order 11

User order 11 reached me through the lead at 13:00. I stopped at the 13:00:40 clock reading. At that moment I had no test, capture, build, measurement or machine-lock line running. My only background task started afterwards for this record (a git ancestry read), and I stopped it at 13:04. I reverted nothing.

The user decided between 13:03 and 13:07 to continue on a 64 GB device and to leave no uncommitted change. So between 13:08 and 13:14 I committed every change of mine as WIP, unverified, in the six topic commits planned below:

| Commit | SHA | Status |
| --- | --- | --- |
| C1 martial forms | 64959d547e | unverified |
| C2 kick | 0af2cff801 | unverified |
| C3 throw | 9011e81a70 | unverified |
| C4 forehand | 568f7097f2 | unverified |
| C5 sprint start | 550718979a | unverified |
| C6 defend test | 9342162685 | unverified |

Each body opens with "Unverified". I pushed nothing; the lead pushes.

**Verification status: none of these commits has run.** No vitest, capture or type check has run on them since the round began at 10:52. The round's one verification batch waited for the heavy slot: motion-visual held it from 12:18 with an eta of 45 minutes, and scaffold-cli and motion-everyday were queued ahead of me. The successor, on the 64 GB device, takes a slot line in `.wiki/architecture/machine-lock.md` and runs this batch once, in the background:

1. From `packages/motions`, one vitest run (`pnpm test <paths>`) over:
   - `src/sport/` AutoMovieMotionHumanSport, Throwing, MartialArt and Court tests;
   - `src/striking/` StrikeKick, Strike, StrikeRows, StageFight, Fencing and Melee tests;
   - `src/firearm/AutoMovieMotionHumanFirearm.test.ts` and `src/reaction/AutoMovieMotionHumanReaction.test.ts`;
   - `src/internal/martial-forms/martial-art/plan.test.ts` and `src/internal/martial-forms/MartialArtStancePhrase.test.ts`;
   - every `src/internal/sprint-start/*.test.ts`;
   - `src/internal/striking-actions/prepareHumanStrikeDefend.test.ts`.
2. `pnpm --dir packages/motions node:capture -- --case ball`, drawn: the forehand's stills.
3. `pnpm --dir packages/motions node:capture -- --case athletics,martial,striking-kicks,throw,throw-variation --verdicts`.

Several commits depend on peers' work:

- C3 (the throw set) needs motion-core's `HUMAN_STYLE_MANNER` line `throwObject: []`;
- C4 (the forehand) needs motion-core's `Weapon.strike` alignment before its capture can pass;
- C5 (the sprint set) needs motion-core's body `sex` and `IBear` fields.

Fix any red the batch finds by cause, in new commits on top.

### Changes committed unverified, by commit

Other changed files in the same folders belong to peers:

- `executable/cases/` dance, exercise, mat, stairs and stretch cases are motion-everyday's;
- the interface's Base, Bearing, Body, Coupled, DefenceOutcome, Exercise, Flight, Flinch, Meeting, Ritual, Seated, Step, Stretch, Weapon and WeaponExtend files are motion-core's or motion-everyday's;
- `weaponStrike.ts`, `weaponDefend.ts`, `flinch.ts` and `authoring/AutoMovieMotionHumanWeapon*` are motion-core's.

The SHAs are in the table above. `AutoMovieMotionHumanSport.test.ts` holds three topics, and all of it went into C4.

| Commit | Path | Change and why | Issue |
| --- | --- | --- | --- |
| C1 martial forms | `packages/motions/src/internal/martial-forms/martial-art/plan.ts` | Plants the stepping foot also at the act's start and end (instant windows `[0, 0]` and `[1, 1]`, as `wardrobeFootPassage` does). The act used to end with that foot bearing nothing, so `frontStance` after `karatePunches` entered on one planted foot (website 48434398903, `k1.workout#1`) | Refs #4947 |
| C1 | `packages/motions/src/sport/AutoMovieMotionHumanMartialArt.test.ts` | Asserts both feet planted at the end and mid-act | Refs #4947 |
| C2 kick | `packages/motions/src/internal/striking-actions/kick/planKick.ts` | The wind-up pole stands a thigh ahead of the kicking hip (`±hipHalfWidth`), not on the root's centre line | Refs #4872 |
| C2 | `packages/motions/src/striking/AutoMovieMotionHumanStrikeKick.test.ts` | Places each kick's bag at its own range: the round kick at 0.8 m, the push kick at the thigh and shank ahead of the hips. The old shared 0.8 m sat inside the push kick's leg (the `StrikeKick` red) | Refs #4872 |
| C3 throw | `packages/interface/src/motion/IAutoMovieMotionHumanThrowObjectParams.ts` | `throwObject` takes the action's own parameters (a held or named prop; overarm, underarm or toss; a target point or a person's region) and drops `manner`, which no delivery composes | Refs #4935, #4916, #4955 |
| C3 | `packages/motions/src/internal/ball-delivery/prepareHeldThrow.ts` (new) | The held-prop release shared by `throwBall` and `throwObject` | same |
| C3 | `packages/motions/src/internal/ball-delivery/prepareObjectThrow.ts` (new) | Throws the held or named prop at the style's drawn release angle. A style without a delivery row, an attitude or an implement is refused on its axis | same |
| C3 | `packages/motions/src/internal/ball-delivery/prepareStyledSportBallThrow.ts` | `throwBall` over `prepareHeldThrow` | same |
| C3 | `packages/motions/src/sport/AutoMovieMotionHumanThrowing.ts`, `AutoMovieMotionHumanThrowing.test.ts` | `Throwing.throwObject` over the new parameters; the old release-frame template becomes `Throwing.pass`; tests for both | same |
| C4 forehand | `packages/interface/src/motion/IAutoMovieMotionHumanForehand.ts` (new) | Fields `tool`, `ball`, `target`, `impact`, a required `recovery` (no source gives the return), `speed`, `lift` and `hand`. Events are `ready`, `strokeStart`, `stroke`, `contact`, `strokeEnd` and `relax` | Refs #4933 |
| C4 | `packages/interface/src/motion/index.ts` | Mine is one line, the export of `IAutoMovieMotionHumanForehand`; there is no other hunk | same |
| C4 | `packages/interface/src/motion/IAutoMovieMotionHumanLexiconPrecisionSportParams.ts` | The `tennisForehandReturn` row names the forehand's parameters | same |
| C4 | `packages/motions/src/internal/ball-sport/forehand/FOREHAND_PEAK.ts`, `FOREHAND_TIMING.ts`, `planForehand.ts` (new) | The head's peak speed and the swing and follow timing from Landlinger et al. 2010 (below). The plan: `Weapon.strike` of the racket face onto the ball's live centre at `impact`, then `Custody.strike` launches it toward `target` | same |
| C4 | `packages/motions/src/sport/AutoMovieMotionHumanSport.ts` | `Sport.forehand` and its documentation. Athletics' `@throws` gains `participant` on `sex` (C5) | Refs #4933, #5057 |
| C4 | `packages/motions/src/executable/cases/ballStrikeCases.ts`, `cases/internal/ballStrikeCaseBall.ts` | The `ball-forehand` capture case, which measures the face's gap to the ball, the strings' normal along the return, the head's side and the ball's return. The ball helper takes the ball's kind | Refs #4933 |
| C4 (also C5's and #4865's tests) | `packages/motions/src/sport/AutoMovieMotionHumanSport.test.ts` | Three tests: the forehand (clock, launch, refusals), the set's stratum read from the body's sex (#5057), and the drive sized by intensity with the set kept (#4865) | Refs #4933, #5057, #4865 |
| C5 sprint | `packages/motions/src/internal/sprint-start/prepareSprintStart.ts` | Bears each set hand with `AutoMovieMotionHumanBearing.bear` (`shape: "bridge"`, `align: "frame"`, `set` to `release`). `Reach.arm` declared no plant, so the hands bore nothing, the cause of both `prepareSprintStart` reds. It uses motion-core's `IBear` fields, uncommitted in their tree at 13:00 | Refs #5004 |
| C5 | `packages/motions/src/internal/sprint-start/planSprintStart.ts` | Reads `body.sex`, and refuses a body without it (`participant` on `sex`). Sizes the drive's excursions (hips' push, rear foot's recovery) by `modifiers.extent`, which it computed and never read | Refs #5057, #4865 |
| C5 | `packages/motions/src/internal/sprint-start/sprintStartSet.ts` | `sex` is required; it no longer defaults to male | Refs #5057 |
| C5 | `packages/motions/src/internal/sprint-start/ISprintStartPrimitives.ts`, `athleticsSetPrimitives.ts` | Pass the extent through and size the trunk's rise over the drive by it | Refs #4865 |
| C5 | `packages/interface/src/motion/IAutoMovieMotionHumanAthletics.ts` | Drops `sex`, citing the per-sex offsets read from the body. Documents what `manner` sizes. Replaces the stale "crouch takes 1.5 s" with the drawn crouch | Refs #5057, #4865 |
| C5 | `packages/motions/src/executable/cases/athleticsCases.ts` | Makes each capture body with its surveyed person's sex (`HumanPopulation.ENDS`) and checks that sex's centre-of-mass offset | Refs #5057 |
| C6 defend | `packages/motions/src/internal/striking-actions/prepareHumanStrikeDefend.test.ts` | "moves each kind's own parts into the strike's line" checks two things. Cover, parry, elbow block, high block and check offer their own limbs. Slip, sway and roll move the head off the hips by at least the documented margins | Refs #4881 |

Follow-ups for other owners:

- **C4:** the gallery's `MISSING_COMMANDS` and `refusedUntil` marks for `tennisForehandReturn` stay until `ball-forehand` passes. The template owner then removes them, and tests-ci binds the row and adds `recovery` to the `SCENES_GAMES` call.
- **C3:** tests-ci adds `pass` to `MotionInventory.PUBLIC_NAMES`.
- **C5:** tests-ci's gallery-body change already landed as b597104ece, before C5.

The shared `.wiki/issues/dossier.md` holds these lines of mine. Per the lead's 13:07 rule, triage-wiki commits that file last, with everyone's lines:

- the 12:40 status notes on the lines addressed to me;
- the 12:53 note on #5017's knights timeout;
- the 12:59 #4865 request to motion-core.

### Accepted issues: state, next step, blockers

| Issue | State | Next step | Blocker or open request |
| --- | --- | --- | --- |
| #3974 arrest | not started | frisk, handcuff and escort over the landed `Grappling` holds and `Touch` | none beyond #4937's rows (landed) |
| #4002 captive | not started | after #3974 | #3974, #4964 |
| #4862 public templates | martialArt, perturb and kickBall are public | gymnastics (#4930), baseball (#4935), chiSau; racket `readyPosition`, `splitStep` and `golfAddress` refuse, since every place and angle is provisional and must become a required parameter | stagger: motion-core's standalone stagger |
| #4865 style (motion-core's issue, my families) | athletics committed in C5 (550718979a, unverified); analysis below | verify C5; add one plan test per strike family once the primitives read the extent | motion-core: 12:59 line (primitives read the manner's extent), 12:05 line (`throwObject: []`) |
| #4871 knockdown landing | issue read at 13:00, not researched | run `node:capture --case reaction,reaction-sweep --verdicts`, then measure the displayed seat collider against the landing event | the knockdown is `internal/human-reaction` (motion-core); route the measured cause |
| #4872 round and air kicks | landed 6e217cc444, 0551838c91, 864d3b932b | verify C2 (0af2cff801, unverified); capture verdicts | the untargeted kick's extension event and the redirect's pivot and bearing-feet stance (motion-core lines, 09:47) |
| #4880 kick accuracy | landed b576fa3c61, resolved awaiting merge | none | none |
| #4881 defend | ships | verify C6 (9342162685, unverified); capture verdicts `striking-jab-cover`, `striking-fooled`, `striking-observed-cover` | none |
| #4895 sprinter's hands | closed by 6ee83dbbd5 | none | none |
| #4908 clinch template | landed b576fa3c61 | none | none |
| #4915 two-hand ball | bound by tests-ci 066af25daa and 281f2cdbd3; row 59ed11a2ce | the restored scenes' bakes and stills | #4965 for five-a-side |
| #4919 water entry | planned: `Flight.prepareFeetFirstWaterEntry` from the edge into an immersed hold, the take-off and entry posture as required parameters | develop | mid-pool entries: motion-core's surface-stroke standing base (10:26 line) |
| #4921 kickBall | landed 417b2feaf7 | capture verdicts, kicking scenes' bakes | none |
| #4930 gymnastics | not started | state the handstand by arm lean and chest tip (motion-core's #4969 answer, dossier line 430) | none |
| #4931 field events, #4932 relay baton | not started | develop | none known |
| #4933 racket and club | forehand committed in C4 (568f7097f2, unverified) | verify `ball-forehand`; golf drive and putt (Grober 2010 timing read) | motion-core: `Weapon.strike` alignment (12:22 line) |
| #4934 volleyball | bound by tests-ci 281f2cdbd3 | bake | none |
| #4935 baseball | `pitch` through `throwObject`, committed in C3 (9011e81a70, unverified) | batting stance and hit, catcher crouch, fielding | C3's `throwObject: []` |
| #4936 open-hand strikes | rows landed b576fa3c61, 0c919ed04c | none in my paths | StageFight reds: the arm planner's clearance and the stage headbutt (motion-core, 11:45 lines) |
| #4937 grab, #4938 shove, #4939 clubSwing | landed b576fa3c61, 436463f55f | none | none |
| #4940 reactions, #4941 evade | rows landed | none in my paths | `shoved` waits on motion-core's stagger; Reaction rows red on `dodge` (`Guard.prepareStep`'s ankle-span bound, motion-core) |
| #4942 grapple | not started | template over the grapple law (judo-randori's `refusedUntil`) | none known |
| #4943 wind and bind | bound by tests-ci 281f2cdbd3 | none in my paths | the duel's `wind` refusal: `Weapon.stageBlade` admits no advance (motion-core, 11:45 line) |
| #4945, #4946, #4949 to #4954, #4961, #4962, #4965 | not started | develop | none known |
| #4947 martial forms | landed 9e9ce546fc, 30ac0a64a5 | verify C1 (64959d547e, unverified) | none |
| #4955 thrown weapons | `throwObject` refuses them on their axes (C3) | a cited release angle and in-flight attitude per weapon | motion-core 12:07 line |
| #4960 perturbation | `perturb` public (0c919ed04c) | a slip input; scene records, bakes, stills | none known |
| #4969 handstand wrist | motion-core answered (dossier line 430): the wrist stays at 80 degrees | consumed by #4930 | none |
| #4986 basketball | not started | layup over motion-core's one-foot `Flight.takeoff`, which now carries a running entry | none |
| #5004 sprint set f-small | C5's `Bearing.bear` fix (550718979a, unverified) | verify C5 | motion-core: `IBear` (11:45 line) and bearing parts as bone sets (dossier line 509) |
| #5057 sprint sex | committed in C5 (550718979a, unverified) | verify C5 and name its SHA on tests-ci's 12:35 line (tests-ci's b597104ece already landed) | motion-core: body `sex` and `create(..., sex)` |

Open request lines of mine to motion-core, by dossier line at 13:04:

- 498 to 500, 508 to 510 (2026-12-09 and 2026-12-10);
- 517 to 524 (08:34, 08:41, 09:47: capture reds);
- 529 (09:55: Court walk arrival);
- 531 (10:26: #4919 mid-pool);
- 532 (10:24: flinch with a held prop, and the flinch's cut window);
- 533 to 535 (11:45: stage headbutt, #4994 census, the sprint set's `IBear`);
- 536 (12:05: `throwObject: []`);
- 537 (12:07: thrown weapons);
- 538 (12:22: strike alignment);
- 561 (12:59: #4865 extent in the primitives).

Line 539 (12:28) goes to tests-ci, which answered at 12:35.

### Warnings received and corrections

| When | From | Breach | Correction |
| --- | --- | --- | --- |
| 11:35 | auditor | I measured one item at a time with foreground probes, and edited a probe file with `sed -i` | I stopped iterating. From 11:36, every remaining quantity was measured in one background batch outside the checkout, and all edits since go through the editor |
| 12:03:46 | auditor | Shell tools (`cat`, `sed`, `tail`, `awk`, a loop) on repository files, against `.agents/skills/development/convention.md:75` | From the next call: Read, Grep and Glob to read, Edit to change, TypeScript for multi-file scripts, Grep to check the lock. The item 644 `until` loop was stopped. The auditor recorded my #5009 step 2 line (the 70 larger suites not yet read in full) as compliant; they are still unread |

## Landed

Each commit's first pushed head and that head's `test-run`. The last completed `test-run`, 48465049812 on 5fc163f758 (log read at 12:55), fails in my paths only on the 14 tests listed under "CI reds in my paths" below; every other test in my paths passes there.

| Commit | Content | Issues | First pushed in, `test-run` |
| --- | --- | --- | --- |
| b576fa3c61 | `StageFight` (slap, backhand, poke, shove), `Grappling` holds (headlock, grab, choke, hairPull), `Reaction` rows (give, slapped, grabbed, pushed, leanBack, struggle, startle, wince, dodge); gallery binds 17 names | #4937, #4938, #4880, #4908 | 107b09f863, 48337650667 |
| 436463f55f | `Melee` (clubSwing, clubStrike, knife rows of `Fencing`) | #4939 | 107b09f863, 48337650667 |
| 9378ae0087 | WIP checkpoint by a cancelled session: clinch `headlock` grip, dominant-hand StageFight rows, `stage-fight` capture cases, athletics reaction to the gun (`release` event), `AutoMovieMotionHumanMartialArt.martialArt` with reported draws, knee and swim #4875 tests | none (Refs only by message) | f461907fdd, 48353118776 |
| 6ee83dbbd5 | sprint start keys each arm with `Reach.arm` on the crouching body; set fit judged by film bounds | #4895; Refs #5004 | fee7dc55de, 48380366112 |
| 9e9ce546fc | martial-art forms and stance phrases key their arms with `Reach.arm`; `frontStance` kind | Refs #4947, #4971 | fee7dc55de, 48380366112 |
| 30ac0a64a5 | `Kind2` excludes `frontStance` (the TS2741 that failed `build` on 6cbf03ce90) | Refs #4947 | 1a50d7719b, 48434399194 |
| 9e9668fa00 | grappling rows test split into one test per row | none | fee7dc55de, 48380366112 |
| 6e217cc444 | the strike lexicon's 34 names as rows of punch, closeStrike, footStrike, kick and knee | Refs #4882, #4872, #4994 | fee7dc55de, 48380366112 |
| 0c919ed04c | `stageSlap`, `stagePalmStrike`, `stageHeadbutt`, `duck`, `diveForCover`, `perturb`, `restrain`, `Firearm.draw`/`holster`; the nine skipped tests and the 0.3 m dodge restored | Refs #4936, #4940, #4941, #4960, #4862, #4882, #4994 | fee7dc55de, 48380366112 |
| 0551838c91, bfd28814d2 | each strike template declares its family; `STRIKE_ROWS` holds each row's fixed parameters; the held strike's refusal without its debugging dump | Refs #4872, #4881, #4994 | 066af25daa, 48447809999 |
| 864d3b932b | a redirected kick drives on with the leg its interrupted kick lifted | Refs #4872 | 066af25daa, 48447809999 |
| 417b2feaf7 | `AutoMovieMotionHumanSport.kickBall`; phase lengths required; `ball-kick` case | Refs #4921 | b9fd77393c, 48452217814 |
| 59ed11a2ce | the lexicon's `twoHandCatch` row takes the catch template's `{ partner, ball, intercept }` | Refs #4915 | b9fd77393c, 48452217814 |

## Round of 2026-12-10 10:52 to 13:00 (brief revision 3): research and findings

Research read `test-run` 48447809999 (066af25daa), 48455450282 (ae1f44c458) and 48465049812 (5fc163f758), `website` 48434398903 (1a50d7719b), and every request line addressed to motion-combat. One research batch ran at 11:36 on the working tree, outside the checkout. It covered the kicks against bags at several distances and the head strikes at 0.30, 0.35 and 0.40 m; the numbers are in the dossier's 11:45 headbutt line. Nothing developed in this round has run since its edit.

The heavy slot was held from 12:16 (render-perf, then motion-visual, eta about 13:03), so the batch widened twice:

- 12:17 to 12:35: the forehand's capture case (`ball-forehand`), #5057 and #4881's per-kind test;
- 12:55 to 12:59: #4865 in athletics (below).

Findings that need no code of mine:

- #5017, the knights timeout (tests-ci's 12:19 line): `prepareStagedBladeAction.ts:19-30` is a single `Weapon.stageBlade` call inside `prepare` and holds no plan. Each pacing `attempt` re-plans the thrust, so planning it once per pacing belongs to `Weapon.stageBlade` or `preparePaceHumanMotion` (motion-core). The note is in the dossier at 12:53.
- Knights `tor.flinch#1` and carried-off `gst.borne#1` come from `internal/human-reaction`'s `flinch` (motion-core), routed at 10:24.

### CI reds in my paths, by cause

| Red | Cause | Fix (committed unverified at 13:08 to 13:14; see the handover table) |
| --- | --- | --- |
| martial-forms `k1.workout#1` (website): the left foot bears nothing as `frontStance` starts after `karatePunches` | the martial-art plan declared the stepping foot's plant from `ready` to `relax` only, so the act ended with that foot bearing nothing, and the next act's entry read one planted foot | `martial-art/plan.ts` also plants the stepping foot at the start and at the end (instant windows `[0, 0]` and `[1, 1]`, as `wardrobeFootPassage` does), where its bearing holds it down; a `MartialArt` test asserts both feet planted at the end and mid-act |
| both `prepareSprintStart` tests (#5004) | `Reach.arm` keys the set hands but declares no plant window for them, so the hands bear nothing on the track | `prepareSprintStart.ts` bears each set hand with `AutoMovieMotionHumanBearing.bear` (`shape: "bridge"`, `align: "frame"`, from `set` to `release`); the file uses motion-core's `IBear` fields, uncommitted in their tree at 13:00 (dossier 11:45 line); C5, 550718979a |
| `StrikeKick` striking legs, push kick | the test placed the bag 0.8 m ahead for both kicks, inside the push kick's leg, which drives the sole a leg's length ahead of the hips; the kick's wind-up pole stood on the root's centre line, not before the kicking hip | the test places each kick's bag at its own range (the round kick 0.8 m, the push kick the thigh and shank ahead of the hips); `planKick`'s wind-up pole stands a thigh ahead of the kicking hip |
| `Reaction` dodge | `Guard.prepareStep` bounds a step by the entry's ankle span | motion-core's `prepareHumanGuardStep` (uncommitted in their tree) |
| `StageFight` slap rows and aim | the arm trajectory planner's clearance (cause (1)) | routed |
| `StageFight` stage headbutt | the head strike reaches its goal by the hips' hinge alone and stays 36 to 94 mm short | routed 11:45 |
| `Fencing`, `Melee`, and `authoring/AutoMovieMotionHumanWeaponStageBlade.test.ts` | `Weapon.stageBlade`'s staged cut admits no advance before the reachability read (cause (2)); the hanging guard refuses in the arm seed | routed; the authoring file is motion-core's (11:45 line) |
| `Firearm` shot | keyed `Reach.arm` turns the gun hand 1 degree of the recoil pose's 10 in the 0.07 s rise (cause (4)) | routed |
| `Court` defender placed walk | arrival misses the authored point or heading | routed 09:55 |

### Requests answered in this batch

| Request | Answer |
| --- | --- |
| tests-ci 10:30 (`pitch`, #4935) and motion-everyday 11:07 (`tossHeld`, `throwAimed`, `toss`, #4916) | `AutoMovieMotionHumanThrowing.throwObject` now takes the action's own `IAutoMovieMotionHumanThrowObjectParams`: the prop the hand holds (or the named one), thrown overarm, underarm or as a toss at a target point or a person's region, released at the style's drawn angle (`prepareObjectThrow`, sharing `prepareHeldThrow` with `throwBall`). Styles without a delivery row, attitudes and implements are refused on their axis (#4955). The contract drops `manner`: no delivery composes one (`throwingThrowObject` sequences fixed phases), yet `HUMAN_STYLE_MANNER` listed `throwObject: FULL` because the contract declared it, so a performer's style filled a manner the throw cannot honour. motion-core sets `throwObject: []` (its `Exact` table requires it once the field is gone), so this commit waits for that line. The old release-frame template is `Throwing.pass`; tests-ci adds `pass` to `MotionInventory.PUBLIC_NAMES` |
| tests-ci 10:01 martial-forms `k1.workout#1` | fixed above |
| tests-ci 10:30 `tennisForehandReturn` | committed unverified in C4 (568f7097f2): `AutoMovieMotionHumanSport.forehand` (`planForehand`) over its own `IAutoMovieMotionHumanForehand.IParams` (`tool`, `ball`, `target`, `impact`, a required `recovery`, `speed`, `lift`, `hand`), which the lexicon row now names; tests-ci binds the row and adds `recovery` to `SCENES_GAMES`' call. Its commit waits on motion-core's `Weapon.strike` alignment (12:22 line, #4933 below) |

### #4875 (seed and skill) in my families

Varying and tested: knee (`kick.delivery`), martial art (`martialArt.punch`, `martialArt.horse.sink`), athletics (the crouch and the reaction to the gun), swim crawl (`swim.crawl.period`), catch (the give), throw (`throwBall.<style>.elevation` and `.wrist`, now also for `throwObject`). Routed to motion-core (2026-12-09 line): guard (`Guard.take`, `.hold`), climbLadder (`Base.climb`) and swim's other strokes (`Base.swim`), since those templates only hand their clock to a primitive that draws nothing.

### #4865 (style) in my families: read 12:35 to 12:40, developed 12:55 to 12:59

`HUMAN_STYLE_MANNER` fills each member a family's `manner` admits, and `resolveMotionManner` turns them into modifiers: `pace` sets the tempo; `intensity` sets the extent; `variation` jitters both; `effort` sets the tempo, hold, extent, curvature and bend. A filled member changes a family only where it reads that modifier:

| Family | Reads | Members that change nothing |
| --- | --- | --- |
| martialArt, racket (`courtStroke`), ballSport (`planBallSport`) | the clock and the extent | none |
| punch (`["variation"]`), defend (`pace`, `variation`) | the aim spread; the clock | none |
| swim | motion-core's `surface-swim` reads the clock and the extent | none |
| kick, knee, closeStrike, footStrike, guard, clinch, kickBall | the manner goes to the phase clock only (`Phases.sequence`) | `intensity`, and `effort`'s size (extent, curvature, bend) |
| athletics | the clock, and (C5, 550718979a, unverified) the extent on the drive's excursions | none |
| throwObject | nothing | all four (contract drops `manner`, 12:05 line) |
| gymnastics, baseball | no public template yet (#4862) | all four |

Decided by source at 12:59. The manner contract sizes "the excursions about the base and the free-space amplitudes (... a stroke's reach)". The issue's comment records that striking asked for the full manner on these families. Narrowing would drop what the contract and that request promise, so I honour the members rather than narrow them.

- **Athletics** (C5, 550718979a, and its test in C4, 568f7097f2; unverified). `planSprintStart` sizes the drive's excursions off the set by the extent it already computed and left unread: the hips' push, the trunk's rise and the rear foot's recovery reach. The set keeps its contacts and measured offsets. The test "sizes the drive off the set by the manner's intensity and keeps the set" (`AutoMovieMotionHumanSport.test.ts`) checks that at `set` the hips and rear foot match the neutral start, and that at block exit each travels half the neutral distance under half intensity. The contract's stale "crouch takes 1.5 s" became the drawn crouch.
- **Strike families, guard and clinch** (routed 12:59). Their free-space amplitudes are planned inside motion-core's `Weapon.strike`, `Guard` and `Grappling`, which read no manner. No public entry exposes the extent, so a template cannot honour it. Once those primitives size their excursions by the extent, I add one plan test per family.
- **The table-driven `reaches` test** is `perform/AutoMovieMotionHumanStyle.test.ts`, motion-core's.

### Features, by what they need

| Issue | Names | Plan | Blocker or cost |
| --- | --- | --- | --- |
| #4933, #4935 | tennisForehandReturn, golfDrive, golfPutt, baseballHit | one implement-stroke template over the lexicon's `IStroke`: `Weapon.strike` of the held tool's face onto the ball's live centre at `impact` (the `kickBall` composition), `Custody.strike` launching it at `speed` toward `target` | each row needs a cited head speed and swing timing. Read (Landlinger et al. 2010, JSSM 9(4) 643-651, read in full between the 11:58:13 and 11:59:25 clock readings): the forehand's peak horizontal racquet head speed, 31.1 ± 1.9 m/s for high-performance youth and 33.1 ± 2.4 m/s for ATP professionals (Table 1); the forward swing reaches impact 0.256 ± 0.058 s (high-performance) and 0.259 ± 0.082 s (elite) after its start, and ends 0.324 to 0.326 s after it (text and Table 2); the head's horizontal speed peaks 0.002 to 0.003 s before impact, so the contact share is about 1; the ball machine fed 20 m/s. Golf: backswing 724 ms, downswing 248 ms (Grober 2010). The forehand template: the row's `impact` seconds less the 0.26 s swing is the backswing, refused when not positive; the return after the follow-through has no source and becomes a required parameter, as #4921 did for the kick, so the row leaves `IStroke` and tests-ci updates the scene's call. The contact: the strike's target an `aimed` frame at the ball's back, `+Y` back along the drive line, its `+Z` from a level roll guide across the line toward the body. Read from the code at 12:20 rather than captured: `contact` alignment is a half turn about the frame's own `+Z` (`HUMAN_REACH_OPPOSED`), so it keeps `+Z` and lays the face's head-to-handle `+Z` toward the body, the head out on the racket side. But `Weapon.strike` wraps its target in an `offset` frame and gives the goal no `align`, so the effector is held with `frame` alignment (`weaponStrike.ts:343-355`, `prepareHumanReachEffectorFrame.ts:54-56`). The strings' `+Y`, the palm's side (the grip is taken from the racket's `-Z`), then faces the player at contact: a backhand's palm. No template input reaches the forehand's contact. Routed to motion-core 12:22 (every strike's effector attitude); the `ball-forehand` capture case measures the strings' normal, the head's side, the face's gap to the ball and the return. Committed unverified in C4 (568f7097f2), before that fix: `FOREHAND_PEAK`, `FOREHAND_TIMING`, `planForehand`, `Sport.forehand`, the interface and its tests |
| #4862 | readyPosition, splitStep, golfAddress | `Trunk.crouch`, `Trunk.lean` and the racket hand's hold | every place and angle in `IAutoMovieMotionHumanRacket` is provisional, so each becomes a required parameter; the split step needs a two-foot hop |
| #4955 | javelin, spear, knife, sling, atlatl, the remaining styles | `throwObject` refuses them on `attitude`, `implement` and `style` | each needs a delivery row with a cited release angle and the prop's attitude in flight |
| #5057 | sprint sex | the stratum lives only in the realistic-human anatomy | committed unverified in C5 (550718979a): `planSprintStart` reads `body.sex` (motion-core's `AutoMovieMotionHumanBody.create(..., sex)`), refuses a body with none (`participant` on `sex`), and `IAutoMovieMotionHumanAthletics` drops `sex`; `athleticsCases` makes each capture body with its surveyed person's sex and checks that sex's offset. The gallery's `PlaygroundBodies` must pass the cast sex in the same push (tests-ci 12:28 line). Committed with the sprint set after motion-core's body `sex` and `IBear` |
| #4881 | defend | a plan test per defence kind | committed unverified in C6 (9342162685): `prepareHumanStrikeDefend.test.ts` "moves each kind's own parts into the strike's line": the offered limbs of cover, parry, elbow block, high block and check, and the head's path off the hips for slip, sway and roll |
| #4919 | waterEntry | `Flight.prepareFeetFirstWaterEntry` from the edge into an immersed hold | the take-off and entry posture are required parameters; mid-pool entries go with the routed surface-stroke fix |
| #4945, #4965, #4930, #4961, #4931, #4932, #4942, #4946, #4949 to #4954, #4956, #4960, #4962, #4986, #3974, #4002 | the remaining feature families | next development batch | the two-foot level push and the routed primitives above |

## Stage-fight rows

| Command | Row of | Fixed |
| --- | --- | --- |
| slap, backhand, poke, shove | `Touch.touch` | effector, tap or press, 1 stroke, dominant hand |
| grab, hairPull, choke | `Touch.touch` | palm or fingertips, squeeze, 1 stroke |
| headlock | `Grappling.clinch` | `headlock` grip, from behind |
| slapped, grabbed, pushed, leanBack | `give` | region and direction |
| startle, wince | `Reaction.flinch` | intensity |
| dodge | `Strike.step` | one side step |
| stageSlap | `StageFight.slap`'s touch | `clear: 0.5`, no contact |
| duck | `Everyday.crouch` | partial, 0.3 s hold |
| diveForCover | `Floor.lieDown` | prone, 3 s hold |
| shoved | none yet | waits on a standalone stagger (motion-core, dossier request) |

## Arm placement in the old-style laws

- Cause: `planSprintStart`, `martial-art/plan` and `MartialArtStancePhrase` placed arms with `humanPlacedArm` and `humanArmPlannedTogether`, which run the two-arm trajectory planner (1.4 to 1.8 s per preparation, `.wiki/optimization/rebaseline.md`). Its pace bound refused a 0.2 s punch, and its clearance search routed the sprinter's hands out to the side (#4895).
- Fix (6ee83dbbd5, 9e9ce546fc): each law plans every channel but the arms and returns the arms' places; the template keys each arm with the public `AutoMovieMotionHumanReach.arm`, a keyed limb track fitted once per key, no planner. The sprint set's hands now bear with `Bearing.bear` instead (above).
- Lost with the planner: the choku-zuki's flank knot and the tai chi transfer's sideways rollback of a forearm radius; the tucked and front elbow presets stand for them until a capture shows otherwise.
- Not yet measured: the preparation time before and after (baseline 3.57 s per sprint preparation in `rebaseline.md`).
