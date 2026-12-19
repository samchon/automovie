# src/models/vehicles/water/AutoMovieArchetypeBoat.ts#AutoMovieArchetypeBoat.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory draws the boat's kind, read hull, layup and dimensions through `AutoMovieCoreModelCompiler.draw` and compiles only declared hull panels, boards, thwart, oar, joint, site, line, material and mass records through `AutoMovieArchetype.compile`; the model compiler computes the placed geometry, mass and contacts, with oar lengths evaluated by own-dimension `derive` laws.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble band, model option and declaration rows from the catalogue and drawn dimensions; compiler-owned calls are genuine model compiler `draw`, `derive` and `compile` services, with no hidden solver, search, loft, sweep, boolean, mass sum or placement routine.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeBoat.create` draws the selected rowboat, canoe or launch hull and its contacts and oars; `archetypeFamilies.test.ts` checks its sound default, dimension extrema and refusals under the shared model laws, and `boatModel.test.ts`, `boatSeatCases.ts` and `oarPlacement.test.ts` check the catalogue hulls, seat spacing, oar locks and refusals.

# src/models/vehicles/water/AutoMovieArchetypeBoat.ts#AutoMovieArchetypeBoat.vehicle

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The model compiler has already placed the boat's oarlocks, oar frames and blade sites; this reader reports the finished hull's waterline samples and, for a rowboat, the oar pivots, handles and blade extents from compiled affordance frames, adding no geometry.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers only read compiled affordance frames and declared dimensions and shape the vehicle sheet; they hold no hidden solver, search, loft, sweep, boolean, mass sum or placement routine.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeBoat.vehicle` reports the boat's waterline samples and rower oars; `boatModel.test.ts` checks that a rowboat has one rower with two oars and a canoe has none, and `oarPlacement.test.ts` checks the oarlock, grip and blade geometry along the locked oar line.

# src/models/vehicles/water/AutoMovieArchetypeCanoe.ts#AutoMovieArchetypeCanoe.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory selects the canoe kind and draws hull, layup and dimensions through `AutoMovieCoreModelCompiler.draw` and `AutoMovieArchetype.compile`; only declared hull panels, boards, thwarts, sites, materials and mass are passed to the model compiler, which computes the placed geometry, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble band, model option and declaration rows; compiler-owned calls are genuine model compiler `draw` and `compile` services, with no hidden solver, search, loft, sweep, boolean, mass sum or placement routine.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeCanoe.create` selects the canoe kind and its catalogue hull and layup with two fixed seats; `AutoMovieArchetypeBoat.test.ts` checks the wrapper produces the canoe kind's parts and dimensions, satisfies the shared model laws and refuses a nonpositive seat height.

# src/models/vehicles/water/AutoMovieArchetypeCanoePaddle.ts#AutoMovieArchetypeCanoePaddle.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory draws the paddle dimensions through `AutoMovieCoreModelCompiler.draw` and compiles only declared shaft, top-grip, blade-loft, site and mass records through `AutoMovieArchetype.compile`; the model compiler computes the placed geometry, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble declaration rows from the drawn dimensions and fixed stock data; compiler-owned calls are genuine model compiler `draw` and `compile` services, with no hidden solver, search, boolean, mass sum or placement routine.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeCanoePaddle.create` builds the canoe paddle's shaft, top grip and blade from its drawn dimensions; `paddleCases.ts` checks its public case promises for grip and blade placement and refusals under the shared model laws.

# src/models/vehicles/water/AutoMovieArchetypeDeck.ts#AutoMovieArchetypeDeck.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory admits the site length and beam with `AutoMovieCoreModelCompiler.fits`, draws the drawing dimensions through `AutoMovieCoreModelCompiler.draw`, and compiles only declared plate, stanchion, rail, repeat, site and material records through `AutoMovieArchetype.compile`; the model compiler computes the placed geometry, repeat counts, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble band and declaration records; compiler-owned calls are genuine model compiler `fits`, `draw`, `derive` and `compile` services, with no hidden solver, search, boolean, mass sum or placement routine.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeDeck.create` builds the deck plates, stanchions, toprail and walking surface from the site length and beam; `deckCases.ts` checks its public case promises with the shared model laws, and `structureModels.test.ts` checks the walking surface and toprail plus the refusals for no length and too narrow a beam.

# src/models/vehicles/water/AutoMovieArchetypeDinghy.ts#AutoMovieArchetypeDinghy.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory draws the dinghy dimensions through `AutoMovieCoreModelCompiler.draw` and compiles only declared hull-loft, transom, stem, cockpit, spar, sail, joint, site, line, material and mass records through `AutoMovieArchetype.compile`; the model compiler computes the placed geometry, mass and contacts, with boom and luff evaluated by own-dimension `derive` laws.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble declaration rows and own-dimension law data from the drawn dimensions; compiler-owned calls are genuine model compiler `draw`, `derive` and `compile` services, with no hidden solver, search, boolean, mass sum or placement routine.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeDinghy.create` builds the sailing dinghy's hull, spars, sail and contacts from its drawn dimensions; `dinghyCases.ts` checks its public cases under the shared model laws, and `waterCraftModels.test.ts` checks the published-size figures and seed invariance.

# src/models/vehicles/water/AutoMovieArchetypeDoubleScull.ts#AutoMovieArchetypeDoubleScull.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory draws the shell dimensions through `AutoMovieCoreModelCompiler.draw` and compiles only declared hull-loft, deck, seat, rail, footplate, scull, joint, site, material and mass records through `AutoMovieArchetype.compile`; the model compiler computes the placed geometry, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble declaration rows from the drawn dimensions and staged station data; compiler-owned calls are genuine model compiler `draw` and `compile` services, with no hidden solver, search, boolean, mass sum or placement routine.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeDoubleScull.create` builds the two-station racing shell with four articulated sculls and sliding seats; `waterCraftModels.test.ts` checks its published figures and `AutoMovieArchetypeDoubleScull.test.ts` checks its hull vehicle sheet and shared model laws, while `paddleCases.ts` checks the public cases.

# src/models/vehicles/water/AutoMovieArchetypeDoubleScull.ts#AutoMovieArchetypeDoubleScull.vehicle

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The model compiler has already placed the shell's slides, scull frames and blade sites; this reader reports the finished hull's waterline samples and each station's slide, oar pivots, handles and blade extents from compiled affordance frames, adding no geometry.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers only read compiled affordance frames and declared dimensions and shape the vehicle sheet; they hold no hidden solver, search, loft, sweep, boolean, mass sum or placement routine.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeDoubleScull.vehicle` reports the hull waterline samples and the bow and stroke slide stations each with two sculling oars; `AutoMovieArchetypeDoubleScull.test.ts` checks the four sampled waterline points, station ids, oar counts and sweep, dip, feather and handle references.

# src/models/vehicles/water/AutoMovieArchetypeKayak.ts#AutoMovieArchetypeKayak.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory draws the kayak dimensions through `AutoMovieCoreModelCompiler.draw` and compiles only declared hull-loft, deck-loft, coaming-path, seat, footplate, connection, site, material and mass records through `AutoMovieArchetype.compile`; the model compiler computes the placed geometry, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble declaration rows from the drawn dimensions and fixed Pungo 120 station data; compiler-owned calls are genuine model compiler `draw` and `compile` services, with no hidden solver, search, boolean, mass sum or placement routine.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeKayak.create` builds the Pungo 120 kayak's hull, deck, coaming, seat and footplate; `kayakCases.ts` checks its public cases under the shared model laws, and `waterCraftModels.test.ts` checks its published-size figures and seed invariance.

# src/models/vehicles/water/AutoMovieArchetypeKayakPaddle.ts#AutoMovieArchetypeKayakPaddle.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory draws the paddle dimensions through `AutoMovieCoreModelCompiler.draw` and compiles only declared shaft, blade-loft, site and mass records through `AutoMovieArchetype.compile`; the model compiler computes the placed geometry, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble declaration rows from the drawn dimensions and fixed stock data; compiler-owned calls are genuine model compiler `draw` and `compile` services, with no hidden solver, search, boolean, mass sum or placement routine.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeKayakPaddle.create` builds the double-bladed kayak paddle with its tips turned from the shaft and thumbs toward the middle; `paddleCases.ts` checks its public cases under the shared model laws, and `waterCraftModels.test.ts` checks the tip and grip axes.

# src/models/vehicles/water/AutoMovieArchetypePullingBoat.ts#AutoMovieArchetypePullingBoat.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory selects the launch kind and draws hull and dimensions through `AutoMovieCoreModelCompiler.draw` and `AutoMovieArchetype.compile`; only declared hull panels, boards, thwarts, sites, materials and mass are passed to the model compiler, which computes the placed geometry, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble band, model option and declaration rows; compiler-owned calls are genuine model compiler `draw` and `compile` services, with no hidden solver, search, loft, sweep, boolean, mass sum or placement routine.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypePullingBoat.create` selects the launch kind with its five fixed thwarts; `AutoMovieArchetypeBoat.test.ts` checks the wrapper produces the launch parts and dimensions, satisfies the shared model laws and refuses a nonpositive length, while `boatSeatCases.ts` checks the launch thwart spacing.

# src/models/vehicles/water/AutoMovieArchetypeRowboat.ts#AutoMovieArchetypeRowboat.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory selects the rowboat kind and draws hull and dimensions through `AutoMovieCoreModelCompiler.draw` and `AutoMovieArchetype.compile`; only declared hull panels, boards, thwarts, oars, joints, sites, lines, materials and mass are passed to the model compiler, which computes the placed geometry, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble band, model option and declaration rows; compiler-owned calls are genuine model compiler `draw`, `derive` and `compile` services, with no hidden solver, search, loft, sweep, boolean, mass sum or placement routine.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeRowboat.create` selects the rowboat kind and its read hull with paired oars; `AutoMovieArchetypeBoat.test.ts` checks the wrapper produces the rowboat parts and dimensions, satisfies the shared model laws and refuses a nonpositive draft, while `boatSeatCases.ts` checks the rowboat thwart spacing and oarlocks.

# src/models/vehicles/water/AutoMovieArchetypeScenicShip.ts#AutoMovieArchetypeScenicShip.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory draws the kind and dimensions through `AutoMovieCoreModelCompiler.draw` with declared profile bands and compiles only declared hull-loft, rail-path, post, fitting, site, material and mass records through `AutoMovieArchetype.compile`; the model compiler computes the placed geometry, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble profile bands and declaration rows from the drawn dimensions and staged profile data; compiler-owned calls are genuine model compiler `draw` and `compile` services, with no hidden solver, search, boolean, mass sum or placement routine.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeScenicShip.create` builds the oared, square-sail and wheelhouse scenic ships with their decks, boarding gaps, helms and rower benches; `scenicShipCases.ts` checks the public case promises under the shared model laws, and `waterCraftModels.test.ts` checks that only the oared ship seats four rowers a side.
