# Archetype findings

Owner: `motion-visual`. Findings in `packages/archetypes/**`, each with what was inspected, what was wrong, what changed and how it was verified.

## Quadruped head tack rode the neck (fixed, `c5ce96788f`, pushed 2026-12-09)

- Issue: #5029, retro-filed 2026-12-09 after audit round 5 found the commit untraced.
- Type-check follow-up: `c5ce96788f` was committed before the type watch completed and carried TS17113 at `prepareEquineExpressionPose.ts:61` (`own ?? carriage.parts[place]!`). The carriage leaves exactly the bone parts without a carrier, and `own` is found for exactly those parts. The fix states that invariant as a `RangeError` refusal instead of a non-null assertion. The two pose suites pass (7 tests, 2026-12-09 22:57). Committed as `199dbcba28` with `Close #5029` at 23:12, on the vitest evidence: the supervisor ordered it (audit round 7) because the restarted type watch had not completed a pass and test-build was red on every head. CI confirmed it: test-build run 48325030266 passed on `0db8043b51`, which contains it. The type watch had not completed a pass since its 23:08 restart.

- Inspected: `src/executable/internal/archetypeCaptureRest.ts`, the dog and horse rest capture subject, during the hardcoding audit the user ordered.
- Wrong: the subject overrode the carriers `ofQuadrupedCarriage` returned, binding the parts whose id was `leftEar` or `rightEar` to `head` by name. The cause was in the owner: `ofQuadrupedCarriage` bound every nodding accessory to `neck`, so wherever the head turns on the neck (the rest's fold, an expression, canine attention) ears, horns, antlers and a bridle stayed on the neck. The expression pose (`prepareEquineExpressionPose`) carried the opposite rule, every nodding part on `head`, so a dog's collar and lead turned with its head under attention.
- Changed: `AutoMovieArchetypeQuadruped.ISpecies.headed` names the nodding parts the head carries (equids: `EquineHeaded`, all of `EquineNodding` but the neck; dog and cat: ears; ox: ears and horns; deer: antlers; camel: none). The carriage binds them to `head`, other nodding parts to `neck`, and refuses a headed id that is not nodding. The expression pose reads the carriage; the entity builder keeps both head- and neck-carried tack on the head link; the capture subject's ear patch is gone.
- Verified: unit suites `ofQuadrupedCarriage`, `prepareEquineExpressionPose`, `preparePoseEquineExpressionPose`, `bodiesQuadrupedEntityArchetype`, `layerCanineAttentionArchetype`, `layerEquineExpressionArchetype` pass locally (one run, 2026-12-09 22:41). Stills of `rest-dog`, `rest-horse` and a canine-attention take are not yet captured; they join the next round's single capture batch (`inventory.md` § Next batch).

## No backless bench (added, `82e197974d`, pushed 2026-12-09)

- Inspected: `AutoMovieArchetypeSeat` on request for #4984 (motion-everyday).
- Wrong: the bench kind always carried ADA 903.4's 455 mm back, so a production needing a backless bench hand-built a model.
- Changed: the `backlessBench` kind, sharing one band table with `bench` minus the back; one to four places; `seat` and `lie`, no `back` or `grip`.
- Verified: `createSeat.test.ts` passes locally (same run). Stills: `archetypes` capture subject `seats` draws every kind; joins the next batch.

## Seats did not break (added, `82e197974d`)

- Inspected: #4956 breakaway's prop side. Doors (hinged), windows (`fractureEnergy`) and beer bottles already declared fracture sets; the chair broken over a back did not.
- Changed: a legged seat takes an optional `fractureEnergy`, in joules; each leg, the back, each arm and a bar stool's footrest break off as fragments with their contacts, the seat stays. Office chair and sofa refuse it; a non-finite or non-positive value refuses.
- Verified: `createSeat.test.ts` asserts no break below the energy, the fragment ids and the remaining seat at it, and every refusal.

## Van and pickup bonnet (already present, no change)

- #4959 asked for a bonnet affordance on the van and pickup. `shellCarBody` emits the `bonnet` hinge and `bonnet-lid` for every car class through the shared `bonnetSwing` band; `shellCarBody.test.ts` covers the pickup.

## Pending routing: archetypes for the entity laws (scaffold-cli report, 2026-12-09)

Verified at `5d8a0f2dc8`: `packages/archetypes/src` has no bird, fish, insect, snake, fixed-wing aircraft, rotorcraft, grass, shrub or flower archetype. Nature holds only `AutoMovieArchetypeTree`; vehicles stop at `AutoMovieArchetypeSpacecraft`. `packages/motions/src/entity` ships `AutoMovieMotionBird`, `Fish`, `Flock`, `Snake`, `Jellyfish`, `Squid`, `Aircraft` and `Rotorcraft`. Each law is generic over the entity's rig `Link` names: the bird's `IWings` binds left and right shoulder links (positive rotation raises the wing) and one fold hinge per wing. An archetype for a law must therefore expose rig links in those roles, with ranges wide enough for the law's full stroke, or the law refuses with `wing-joint`. Not started: it needs a dossier-accepted issue routed to motion-visual first.
