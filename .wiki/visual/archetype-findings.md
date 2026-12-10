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

## Dog proportions from a measured skeleton (fixed, uncommitted at 2026-12-10 11:48)

- Inspected: the `rest-dog` still of 48370042192 and `buildDogBody.ts`, which turns Sutter et al. 2008's tape measures (Mamm Genome 19:713, PMC2748280) into the shared quadruped bars.
- Wrong, by cause: (1) the rump domed above the back with the tail leaving its top, because the hip joint sat at the tail-base height measured on the coat, and the quarters' sphere is centred on the hip; (2) no neck showed, because the neck root sat at the withers (0) and the poll rose only by the neck's radius; (3) the head was thin, its radius half the eye spacing; (4) the stifle and hock came from limb lengths read as joint-to-joint, while Sutter's hind tapes run from the patella to the dorsal tail base and from the hock to the patella.
- Source: the dm_control dog (Apache-2.0, commit `f71c077d23`): its skeleton `suite/dog.xml` and its world-placed skin `dog_assets/SKINbody.stl` (the `dog_skin.msh` skin is in another frame and is unused). Landmarks were measured on them with a TypeScript reader outside the checkout, scaled by the withers height (0.5726 m): hip 0.1304 below and 0.046 behind the tail base, buttock 0.1259 behind the hip, shoulder 0.131 ahead of the withers, neck root 0.0809 below the back, poll 0.258 above it and 0.1453 ahead of the shoulder, stop 0.1493 ahead of the poll, nose 0.0456 below the stop, head radius 0.0789.
- Changed: `DOG_SKELETON_SITES` carries those shares; `buildDogBody` places the patella from the tape triangle, the femur from the hip to it, the tibia to the hock, the trunk and buttock from the sites, the neck root, poll, nose and head radius from them, and the tail's dock at the hip's drop.
- Kept as known proxies, to recheck on the recapture: the round barrel uses the chest girth, so the croup rises about 3.3 cm; the fore stack keeps the shoulder near the withers' height.
- Verified: not yet; `buildDogBody.test.ts` joins the verification round, and the recapture follows the commit.

## Horse limb steps (fixed, uncommitted at 2026-12-10 11:48)

- Wrong: the `rest-horse` limb bars were flat-ended cylinders of different radii, so each joint showed a step.
- Changed: `layQuadrupedBodyArchetype` lays every limb bar above the digit as a capsule (`round`); the pastern keeps its flat sole on the ground.

## Tail as a caudal chain (#5052, uncommitted at 2026-12-10 11:48)

- Wrong: the `rest-horse` tail was one rigid bar, and a tail turn was applied whole at the dock, past the 55° per-joint caudal limit (`QUADRUPED_CAUDAL_LIMIT`).
- Changed: the tail is three caudal bars (`tail`, `tailMiddle`, `tailTip`), each a capsule so a curled joint stays closed (flat cylinders would open a wedge at each joint, as the polygon man's F6 does); `curlQuadrupedTail` shares a whole turn equally among them (each bar's rotation a third of it along the turn's own axis, so the last bar takes the whole turn), and the body pose, the expression channel and the pose planner all curl it that way; the follow-through (`followQuadrupedTail`) and the carried tail (`prepareCarryQuadrupedTail`) already read the chain.

## Breaching wall (#4956, uncommitted at 2026-12-10 11:48)

- Inspected: #4956's breakaway, prop side; doors, windows, bottles and legged seats already broke, a wall did not.
- Changed: `AutoMovieArchetypeWall` takes an optional `breach` rectangle on its face with its `fractureEnergy`. A breaking wall is laid in half-bond courses of the ASTM C90 module (16 by 8 in, joint included); every block whose centre lies inside the breach is its own fragment set, the rest of each breached course one bar on each side, and each run of whole courses one slab. A breach without its calibration, a calibration without a breach, a non-positive calibration, a breach off the face and one holding no block's centre refuse.
- Stills: the capture subject `fracture-wall-breach` draws it intact, then its remainder and blocks in free flight.
