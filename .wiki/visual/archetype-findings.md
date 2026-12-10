# Archetype findings

Owner: `motion-visual`. Findings in `packages/archetypes/**`, each with what was inspected, what was wrong, what changed and how it was verified.

## Quadruped head tack rode the neck (fixed, `c5ce96788f`, pushed 2026-12-09)

- Issue: #5029, retro-filed 2026-12-09 after audit round 5 found the commit untraced.
- Type-check follow-up: `c5ce96788f` was committed before the type watch completed and carried TS17113 at `prepareEquineExpressionPose.ts:61` (`own ?? carriage.parts[place]!`). The carriage leaves exactly the bone parts without a carrier, and `own` is found for exactly those parts. The fix states that invariant as a `RangeError` refusal instead of a non-null assertion. The two pose suites pass (7 tests, 2026-12-09 22:57). Committed as `199dbcba28` with `Close #5029` at 23:12, on the vitest evidence: the supervisor ordered it (audit round 7) because the restarted type watch had not completed a pass and test-build was red on every head. CI confirmed it: test-build run 48325030266 passed on `0db8043b51`, which contains it. The type watch had not completed a pass since its 23:08 restart.

- Inspected: `src/executable/internal/archetypeCaptureRest.ts`, the dog and horse rest capture subject, during the hardcoding audit the user ordered.
- Wrong: the subject overrode the carriers `ofQuadrupedCarriage` returned, binding the parts whose id was `leftEar` or `rightEar` to `head` by name. The cause was in the owner: `ofQuadrupedCarriage` bound every nodding accessory to `neck`, so wherever the head turns on the neck (the rest's fold, an expression, canine attention) ears, horns, antlers and a bridle stayed on the neck. The expression pose (`prepareEquineExpressionPose`) carried the opposite rule, every nodding part on `head`, so a dog's collar and lead turned with its head under attention.
- Changed: `AutoMovieArchetypeQuadruped.ISpecies.headed` names the nodding parts the head carries (equids: `EquineHeaded`, all of `EquineNodding` but the neck; dog and cat: ears; ox: ears and horns; deer: antlers; camel: none). The carriage binds them to `head`, other nodding parts to `neck`, and refuses a headed id that is not nodding. The expression pose reads the carriage; the entity builder keeps both head- and neck-carried tack on the head link; the capture subject's ear patch is gone.
- Verified: unit suites `ofQuadrupedCarriage`, `prepareEquineExpressionPose`, `preparePoseEquineExpressionPose`, `bodiesQuadrupedEntityArchetype`, `layerCanineAttentionArchetype`, `layerEquineExpressionArchetype` pass locally (one run, 2026-12-09 22:41). `campaign-capture` 48370042192 (`983fa57fc1`) drew the `rest-dog` and `rest-horse` stills (§ Rest stills below); no capture subject draws a canine-attention take.

## No backless bench (added, `82e197974d`, pushed 2026-12-09)

- Inspected: `AutoMovieArchetypeSeat` on request for #4984 (motion-everyday).
- Wrong: the bench kind always carried ADA 903.4's 455 mm back, so a production needing a backless bench hand-built a model.
- Changed: the `backlessBench` kind, sharing one band table with `bench` minus the back; one to four places; `seat` and `lie`, no `back` or `grip`.
- Verified: `createSeat.test.ts` passes locally (same run). Stills: the `archetypes` capture subject `seats` draws every kind; `campaign-capture` 48434399085 (`1a50d7719b`, started 2026-12-10 08:51 KST) drew it (its "Draw the rest animals, seats and entity archetypes" step passed), and its artifacts upload after the verdicts. Round 3's `campaign-capture` 48370042192 had already drawn it: its one fitted three-quarter view spans all eight kinds laid on a diagonal, so each seat is about 50 px tall and no part can be judged (the office chair's dark bars read as neither arms nor base). The CI workflow passes no views; motion-visual recaptures it locally with `--views "three-quarter@focus=set/seat-<kind>;right@ortho@focus=set/seat-<kind>"` per kind.

## Seats did not break (added, `82e197974d`)

- Inspected: #4956 breakaway's prop side. Doors (hinged), windows (`fractureEnergy`) and beer bottles already declared fracture sets; the chair broken over a back did not.
- Changed: a legged seat takes an optional `fractureEnergy`, in joules; each leg, the back, each arm and a bar stool's footrest break off as fragments with their contacts, the seat stays. Office chair and sofa refuse it; a non-finite or non-positive value refuses.
- Verified: `createSeat.test.ts` asserts no break below the energy, the fragment ids and the remaining seat at it, and every refusal.

## Van and pickup bonnet (already present, no change)

- #4959 asked for a bonnet affordance on the van and pickup. `shellCarBody` emits the `bonnet` hinge and `bonnet-lid` for every car class through the shared `bonnetSwing` band; `shellCarBody.test.ts` covers the pickup.

## Rest stills from `campaign-capture` 48370042192 (`983fa57fc1`)

- `rest-horse`: the tail is one rigid bar held level behind the lying horse (#5052), and the limb bars are flat-ended with steps at the joints.
- `rest-dog`: the rump rises as a ball above the back with the tail leaving its top, the hind legs stand mid-body, and the head sits on the barrel's front with no neck showing. These need side views before a cause is named.

## Dog proportions from a measured skeleton (#5055, committed unverified as W3 of `motion-visual-handover.md`)

- Inspected: the `rest-dog` still of 48370042192 and `buildDogBody.ts`, which turns Sutter et al. 2008's tape measures (Mamm Genome 19:713, PMC2748280) into the shared quadruped bars.
- Wrong, by cause: (1) the rump domed above the back with the tail leaving its top, because the hip joint sat at the tail-base height measured on the coat, and the quarters' sphere is centred on the hip; (2) no neck showed, because the neck root sat at the withers (0) and the poll rose only by the neck's radius; (3) the head was thin, its radius half the eye spacing; (4) the stifle and hock came from limb lengths read as joint-to-joint, while Sutter's hind tapes run from the patella to the dorsal tail base and from the hock to the patella.
- Source: the dm_control dog (Apache-2.0, commit `f71c077d23`): its skeleton `suite/dog.xml` and its world-placed skin `dog_assets/SKINbody.stl` (the `dog_skin.msh` skin is in another frame and is unused). Landmarks were measured on them with a TypeScript reader outside the checkout, scaled by the withers height (0.5726 m): hip 0.1304 below and 0.046 behind the tail base, buttock 0.1259 behind the hip, shoulder 0.131 ahead of the withers, neck root 0.0809 below the back, poll 0.258 above it and 0.1453 ahead of the shoulder, stop 0.1493 ahead of the poll, nose 0.0456 below the stop, head radius 0.0789.
- Changed: `DOG_SKELETON_SITES` carries those shares; `buildDogBody` places the patella from the tape triangle, the femur from the hip to it, the tibia to the hock, the trunk and buttock from the sites, the neck root, poll, nose and head radius from them, and the tail's dock at the hip's drop.
- Kept as known proxies, to recheck on the recapture: the round barrel uses the chest girth, so the croup rises about 3.3 cm; the fore stack keeps the shoulder near the withers' height.
- Verified: `buildDogBody.test.ts` passed in the 12:18 round (§ Verification round of 12:18). No recapture yet.

## Horse limb steps (#5055, committed unverified in W4)

- Wrong: the `rest-horse` limb bars were flat-ended cylinders of different radii, so each joint showed a step.
- Changed: `layQuadrupedBodyArchetype` lays every limb bar above the digit as a capsule (`round`). The pastern keeps its flat sole on the ground.
- Open: a capsule's cap reaches one radius past the bar's end, and the rest's support height does not count it. The lying horse's tibia sinks 17–19 mm into the floor (§ Verification round of 12:18).

## Tail as a caudal chain (#5052, committed unverified in W4)

- Wrong: the `rest-horse` tail was one rigid bar, and a tail turn was applied whole at the dock, past the 55° per-joint caudal limit (`QUADRUPED_CAUDAL_LIMIT`).
- Changed: the tail is three caudal bars (`tail`, `tailMiddle`, `tailTip`), each a capsule so a curled joint stays closed (flat cylinders would open a wedge at each joint, as the polygon man's F6 does); `curlQuadrupedTail` shares a whole turn equally among them (each bar's rotation a third of it along the turn's own axis, so the last bar takes the whole turn), and the body pose, the expression channel and the pose planner all curl it that way; the follow-through (`followQuadrupedTail`) and the carried tail (`prepareCarryQuadrupedTail`) already read the chain.

## Breaching wall (#4956, committed unverified as W1)

- Inspected: #4956's breakaway, prop side; doors, windows, bottles and legged seats already broke, a wall did not.
- Changed: `AutoMovieArchetypeWall` takes an optional `breach` rectangle on its face with its `fractureEnergy`. A breaking wall is laid in half-bond courses of the ASTM C90 module (16 by 8 in, joint included); every block whose centre lies inside the breach is its own fragment set, the rest of each breached course one bar on each side, and each run of whole courses one slab. A breach without its calibration, a calibration without a breach, a non-positive calibration, a breach off the face and one holding no block's centre refuse.
- Stills: the capture subject `fracture-wall-breach` draws it intact, then its remainder and blocks in free flight.
- Verified: `createWallArchetype.test.ts` passed in the 12:18 round. No still exists; the 12:57 batch was stopped before it reached this subject.

## Face bones and anatomical joint limits (#5045, #5051, committed unverified in W4)

- #5045:
  - Wrong: the ears, jaw and lip were head parts turned about world-frame pivots (`aboutEquineExpressionPose`, `startEquineExpressionPose`).
  - Changed: they are bones parented to `head`, as dm_control's mandible is a body under the skull.
  - The skeleton now has 29 bones. A face bone the species does not lay has an undefined frame.
- #5051, the rule: every bar's joint publishes anatomical bounds (`prepareQuadrupedJointLimit`).
- #5051, the axes:
  - Twist runs along the bar's local +Y.
  - Flexion turns about the model's lateral +X, made square to the bar. Positive flexion swings the far end backward.
  - Abduction is the cross product of flexion and twist.
- #5051, the sources:
  - A dm_control dog range maps to the anatomical axis nearest its own axis at rest, with that projection's sign, and its range is multiplied by the joint count.
  - An equid's six distal joints take flexion from the clinical included angles (`readEquineJointLimits`: the retained cohorts' envelope at ±2 SD).
  - The conversion goes through `back`, the included angle the rest's bars make behind the joint. A joint flexing on the caudal side gets `circle(back − extension, back − flexion)`; one flexing on the cranial side gets `circle(flexion − (360 − back), extension − (360 − back))`.
- #5051, enforcement:
  - The engine's `prepareAdmitArticulatedRotation` throws `Articulated <bone>.<axis> violates its declared range` for any pose outside them.
  - `QuadrupedPoseAngles` turns each bar by the minimal swing (`rotationBetween`) from its carried rest to its goal direction, decomposed onto those axes.

## Verification round of 12:18 (2026-12-10)

The round ran on the uncommitted tree at 12:18:41–12:23:29:

```
pnpm --filter @automovie/archetypes exec vitest run src/animals src/architecture src/executable src/internal/articulated-placement src/internal/equine- src/internal/quadruped- src/internal/mounted-fixtures src/internal/physical-properties src/internal/sport-implements/createThrowingCircle src/internal/track-apparatus/createStartingGate
```

It covered 389 files and 1,296 tests and took 287 s, 91 % of it transform. 18 files failed, with 24 failing tests; three of those files failed at load.

| File | Failing tests | Cause |
| --- | --- | --- |
| `AutoMovieArchetypeEquineFord.test.ts` | load | Ride refusal: `rightForeRadius.flexion` at 6.67 s |
| `layerEquineSpanishWalkArchetype.test.ts` | load | Ride refusal: `leftForeHumerus.flexion` at 1.136 s |
| `prepareLandingsEquineSpanishWalk.test.ts` | load | Ride refusal: `leftForeHumerus.flexion` at 1.163 s |
| `rideQuadruped.test.ts` | 2 | Ride ranges |
| `createEquineTeamArchetype.test.ts` | 1 | Ride ranges |
| `layerEquineLungeLine.test.ts` | 2 | Ride ranges |
| `planEquineFlight.test.ts` | 1 | The flight's femur and tibia flexion |
| `layerCanineAttentionArchetype.test.ts` | 2 | The dog's ranges |
| `foalingEquineFoalArchetype.test.ts`, `nursedEquineFoalArchetype.test.ts` | 1 each | Ranges |
| `planQuadrupedRestArchetype.test.ts` | 2 | Rest fold ranges |
| `afterEquineFallArchetype.test.ts`, `afterEquineLibertyArchetype.test.ts` | 1 each | Rest fold ranges, then the rest tibia 17–19 mm into the floor |
| `archetypeQuadrupedMarks.test.ts` | 4 (rest-dog and rest-horse, soles and folds) | Rest fold ranges. For rest-horse, also `bar()` at `archetypeQuadrupedMarks.ts:271` refusing a box ear plate, and the tibia in the floor |
| `archetypeCaptureCatalog.test.ts` | 1 | `head.flexion` 20.0 outside [-30, 15] in a capture subject |
| `prepareOfQuadrupedSkeletonArchetype.test.ts` | 1 | A stale expectation, "left hip [-20, 20]" |
| `betweenQuadrupedRigDelta.test.ts` | 2 | The fixture builds 23 frames with the head at index 8; the skeleton has 29 |
| `liftedEquineLibertyRows.test.ts` | 2 | A clear tail turns 48.55° where 0 is expected, and the tip-height identity fails. The cause is open: the test reads the tail as one rod, while the chain has three bars and a capsule tip |

### The diagnostic of 12:29

The diagnostic ran at 12:29:15–12:38:29 and recorded each range violation instead of throwing it. It used a Vitest config outside the checkout: `--config <file> --root packages/archetypes`, with `globals: true`. Vitest 5.1.2 has no `--setupFiles` flag. The config's setup file `vi.mock`s `packages/engine/src/internal/articulated-rig/prepareAdmitArticulatedRotation.ts` by its absolute path, appending `{file, test, bone, axis, value, min, max, count}` to a JSONL file.

Run over the 18 files without the throw, 49 tests passed and 9 failed. The 9 are the non-range causes in the table above.

The recorded violations, in degrees:

| Bone and axis | Declared range | Values seen | Where |
| --- | --- | --- | --- |
| `head.flexion` | [-30, 15] | 20.0 | Capture catalog |
| Fore cannon flexion | dog [-10, 110]; horse [-10.3, 159.2] | -168.2 to -159.7 | Lying folds: a wrap of +192 to +200, the carpus over-flexed, its palmar angle about -12 to -20 |
| Left and right fore humerus flexion | dm [-40, 60] | -92.6 to -44 | Rides |
| Fore pastern flexion | dm [-15, 100]; horse [-15.8, 107.6] | -141.9 to -34.2 | Stance hyperextension (palmar angle 246.6 against a greatest 228.4) and swing over-flexion wraps |
| Fore radius flexion | horse [-91.8, 15.1]; dog [-100, 30] | -105 to 46.5 | Rides |
| Hind cannon flexion | dog [-100, 20]; horse [-119, 24] | +74.3 to +127.5 | Lying folds: the hock hyperextended |
| Hind femur flexion | [-130, 60] | 63 to 72.2 | Rides, flight, lunge |
| Hind pastern flexion | dm [-15, 70]; horse [-8.7, 137.3] | -175 to 71.3 | Rides |
| Hind tibia flexion | horse [-44.4, 65.5] | 80.5 (flight); dog -20.9 | Flight |

For scale, the horse's rest palmar angle at the fore fetlock is 212.6°, inside its range [105.0, 228.4]. That range comes from the fetlock studies' 120.4 ± 7.7 / 218.2 ± 5.1 and 120 ± 4 / 210 ± 6.

### Causes

1. **dm_control ranges sit about the wrong zero.** They are offsets from dm's zero pose, but the rig applies them about its own rest. The dog's fore limb stands vertical at rest, and the horse's shoulder, hip and head use the dog's dm offsets. The fix converts each dm range through dm's zero-pose included angle (`dog.xml`), as the clinical ranges are converted. Each limb body's `pos` relative to its parent, in metres:

   | Body | `pos` |
   | --- | --- |
   | `upper_leg_L` | (-0.018108, 0.047237, -0.012597) |
   | `lower_leg_L` | (-0.023037, 0.0311, -0.16702) |
   | `foot_L` | (-0.17914, -0.0056423, -0.13824) |
   | `foot_anchor_L` | (-0.015043, 0.0081311, -0.11993) |
   | `scapula_L` | (0.08, 0.02, 0.14) |
   | `upper_arm_L` | (0.075, 0.033, -0.13) |
   | `lower_arm_L` | (-0.05, 0.015, -0.145) |
   | `hand_anchor_L` | (0.003, -0.015, -0.19) |
   | `finger_L` | (0.02, 0, -0.06) |

2. **The gait's limb solve leaves the stance pastern hyperextended and over-flexes it in swing.** Recheck after cause 1, since the pastern's dm range has the same zero problem.
3. **The authored fixed-footprint rest folds are anatomically wrong.** They over-flex the carpus, and the hind fold (bar angles -95° and -105° from down toward +Z) lays the cannon back and up, where a lying animal lays it forward, about +90°. The folds need re-authoring, and the planner should refuse an out-of-range fold at prepare.
4. **The femur now slopes.** With the dm sites, the dog femur slopes about 52° from vertical. dm's `up` axis now maps to abduction [-20, 20], and dm's `forward` axis to twist: left [-30, 90], right [-90, 30]. The nearest-axis mapping is right, and the test's expectation is stale.

## Test cost (2026-12-10 12:53–12:57)

- No profile came from a Vitest worker:
  - `--cpu-prof` through `--execArgv` wrote none, because threads and forks workers are killed before Node writes it;
  - `NODE_OPTIONS=--cpu-prof` wrote profiles for pnpm and the main process only.

  The next approach is an inspector `Session` opened in a setup file that writes its profile in `afterAll`.
- Per-test durations of five producer suites, from Vitest's JSON report:

  | Suite | Time | Creates | Per create |
  | --- | --- | --- | --- |
  | PourVessel band sweep | 5,975 ms | 1,200 | about 5 ms |
  | ThrowingCircle | 4,948 ms | | about 8 ms (a 128-point hull) |
  | Light | 3,922 ms | | about 0.8 ms |
  | StillRings | 3,715 ms | 800 | about 4.6 ms |
  | layEquineTack | about 1.9 s | about 33 horses | about 58 ms |

  The runs spent 82–91 % in transform.
- An option not taken: `archetypeBandSweep` creates the archetype once per row per seed (200 seeds × rows). Creating it once per seed and reading every row from that one would divide the creates by the row count. It is test-only and has more than 55 callers.
- The ride's cost per sample, on the production path, cannot be measured until the limits pass.
