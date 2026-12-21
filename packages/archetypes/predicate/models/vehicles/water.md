# src/models/vehicles/water/AutoMovieArchetypeBoat.ts#AutoMovieArchetypeBoat.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Factory `AutoMovieArchetypeBoat.create` delegates to `createBoatArchetype`, returning an `IAutoMovieModelDeclaration` with `BOAT_RECIPE_UNITS`, kind/hull/layup choices, oar-length arithmetic laws, hull panels, boards, thwarts, oars, joints, sites, lines and mass for the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Helpers `createBoatArchetype` and `declareBoat` assemble catalogue option tables and plain declaration records from named dimensions only, leaving drawing, oar-length evaluation, geometry, buoyancy and mass properties to the model compiler.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeBoat.create` draws the selected rowboat, canoe or launch hull and its contacts and oars; `archetypeFamilies.test.ts` checks its sound default, dimension extrema and refusals under the shared model laws, and `boatModel.test.ts`, `boatSeatCases.ts` and `oarPlacement.test.ts` check the catalogue hulls, seat spacing, oar locks and refusals.

# src/models/vehicles/water/AutoMovieArchetypeCanoe.ts#AutoMovieArchetypeCanoe.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Factory `AutoMovieArchetypeCanoe.create` delegates to `createBoatArchetype({ ...params, kind: "canoe" }, seed)` to return an `IAutoMovieModelDeclaration` with the tandem canoe hull and layup choices, `thwart0` and `thwart1` seats, boarding contacts and mass for the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The canoe wrapper binds only `kind: "canoe"` before forwarding to `createBoatArchetype`, which emits hull panel, seat station and layup choice declaration nodes without computing buoyancy, geometry or seat frames locally.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeCanoe.create` selects the canoe kind and its catalogue hull and layup with two fixed seats; `AutoMovieArchetypeBoat.test.ts` checks the wrapper produces the canoe kind's parts and dimensions, satisfies the shared model laws and refuses a nonpositive seat height.

# src/models/vehicles/water/AutoMovieArchetypeCanoePaddle.ts#AutoMovieArchetypeCanoePaddle.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Factory `AutoMovieArchetypeCanoePaddle.create` delegates to `createCanoePaddleArchetype(params, seed)`, returning an `IAutoMovieModelDeclaration` over `CANOE_PADDLE_BANDS` and `CANOE_PADDLE_UNITS` with shaft, transverse T-grip, single blade loft, `shaftGrip`, `topGrip` and `bladeTip` sites and mass for the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Helper `createCanoePaddleArchetype` emits only static 56-inch canoe-paddle band references, T-grip and single-blade loft declarations without running local mesh lofting, mass summation or grip frame solving.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeCanoePaddle.create` builds the canoe paddle's shaft, top grip and blade from its drawn dimensions; `paddleCases.ts` checks its public case promises for grip and blade placement and refusals under the shared model laws.

# src/models/vehicles/water/AutoMovieArchetypeDeck.ts#AutoMovieArchetypeDeck.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Factory `AutoMovieArchetypeDeck.create` forwards to `createDeckArchetype`, returning an `IAutoMovieModelDeclaration` directly with ISO 5480 guardrail `DECK_BANDS`, required site `length`, `beam` (bounded strictly above `minBeam = 2 * breadth`) and `plate` limits, declared plate, stanchion, toprail and lower-rail repeats, sites and steel density; the model compiler resolves all draws, repeat counts, geometry, mass properties and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Helper `createDeckArchetype` emits plain declaration nodes and arithmetic expressions over named dimensions only, with no local `fits`, `draw`, `derive` or `compile` calls and no hardcoded deck-plate thickness estimate.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The deck factory `AutoMovieArchetypeDeck.create` declares the weather deck, stanchions, toprails, lower rails and walking surface; `deckCases.ts` checks stanchion spacing and rail openings, and `structureModels.test.ts` checks walking surface width, toprail height, lower-rail opening and refusal of zero length or beam no wider than two stanchions.

# src/models/vehicles/water/AutoMovieArchetypeDinghy.ts#AutoMovieArchetypeDinghy.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Factory `AutoMovieArchetypeDinghy.create` delegates to `createDinghyArchetype`, returning an `IAutoMovieModelDeclaration` with `DINGHY_BANDS`, `DINGHY_UNITS`, `boom` and `luff` draw laws, hull-loft, transom, stem, cockpit, spars, sails, joints, sites, lines and mass for the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Helper `createDinghyArchetype` emits only plain loft, box, strut, joint, site, line and draw-law declaration nodes over named dimensions, leaving spar derivation, loft geometry, contacts and mass to the model compiler.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeDinghy.create` builds the sailing dinghy's hull, spars, sail and contacts from its drawn dimensions; `dinghyCases.ts` checks its public cases under the shared model laws, and `waterCraftModels.test.ts` checks the published-size figures and seed invariance.

# src/models/vehicles/water/AutoMovieArchetypeDoubleScull.ts#AutoMovieArchetypeDoubleScull.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Factory `AutoMovieArchetypeDoubleScull.create` delegates to `createDoubleScullArchetype`, returning an `IAutoMovieModelDeclaration` with `DOUBLE_SCULL_BANDS`, hull-loft, deck, sliding seats, rails, footplates, sculls, joints, sites, running gear and mass for the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Helper `createDoubleScullArchetype` emits plain shell, seat-station, scull-joint and site declaration records without invoking any local draw, compile, loft, mass or placement calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeDoubleScull.create` builds the two-station racing shell with four articulated sculls and sliding seats; `waterCraftModels.test.ts` checks its published figures and `AutoMovieArchetypeDoubleScull.test.ts` checks its hull vehicle sheet and shared model laws, while `paddleCases.ts` checks the public cases.

# src/models/vehicles/water/AutoMovieArchetypeKayak.ts#AutoMovieArchetypeKayak.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Factory `AutoMovieArchetypeKayak.create` delegates to `createKayakArchetype`, returning an `IAutoMovieModelDeclaration` with `KAYAK_BANDS`, hull-loft, deck-loft, coaming-path, seat, footplate, connections, sites and mass for the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Helper `createKayakArchetype` builds only plain Pungo 120 loft, path, connection and site declaration nodes over named dimensions, leaving loft geometry, placement and mass evaluation to the model compiler.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeKayak.create` builds the Pungo 120 kayak's hull, deck, coaming, seat and footplate; `kayakCases.ts` checks its public cases under the shared model laws, and `waterCraftModels.test.ts` checks its published-size figures and seed invariance.

# src/models/vehicles/water/AutoMovieArchetypeKayakPaddle.ts#AutoMovieArchetypeKayakPaddle.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Factory `AutoMovieArchetypeKayakPaddle.create` delegates to `createKayakPaddleArchetype(params, seed)`, returning an `IAutoMovieModelDeclaration` over `KAYAK_PADDLE_BANDS` and `KAYAK_PADDLE_UNITS` with the straight shaft, mirrored non-feathered blade lofts, `leftGrip`, `rightGrip`, `leftTip` and `rightTip` sites and mass for the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Helper `createKayakPaddleArchetype` maps the adjustable length band and symmetric double-blade offsets directly into declaration nodes without computing blade meshes, tip frames or mass properties locally.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeKayakPaddle.create` builds the double-bladed kayak paddle with its tips turned from the shaft and thumbs toward the middle; `paddleCases.ts` checks its public cases under the shared model laws, and `waterCraftModels.test.ts` checks the tip and grip axes.

# src/models/vehicles/water/AutoMovieArchetypePullingBoat.ts#AutoMovieArchetypePullingBoat.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Factory `AutoMovieArchetypePullingBoat.create` forwards to `createBoatArchetype({ ...params, kind: "launch" }, seed)`, returning an `IAutoMovieModelDeclaration` with the five aft-facing thwarts (`thwart0` to `thwart4`), launch hull panels, boarding contacts and mass for the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The pulling-boat wrapper supplies only `kind: "launch"` into `createBoatArchetype`, which emits the five-thwart Navy launch panel and site declarations without local geometry lofting or buoyancy computation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypePullingBoat.create` selects the launch kind with its five fixed thwarts; `AutoMovieArchetypeBoat.test.ts` checks the wrapper produces the launch parts and dimensions, satisfies the shared model laws and refuses a nonpositive length, while `boatSeatCases.ts` checks the launch thwart spacing.

# src/models/vehicles/water/AutoMovieArchetypeRowboat.ts#AutoMovieArchetypeRowboat.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Factory `AutoMovieArchetypeRowboat.create` forwards `kind: "rowboat"` to `createBoatArchetype`, returning an `IAutoMovieModelDeclaration` with rowboat hull choices, oar-length laws, hull panels, boards, thwarts, oars, joints, sites, lines and mass for the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The rowboat wrapper binds only `kind: "rowboat"` before calling `createBoatArchetype`, emitting plain hull and oar declaration records without running local drawing, oar-length solving, lofting or mass calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeRowboat.create` selects the rowboat kind and its read hull with paired oars; `AutoMovieArchetypeBoat.test.ts` checks the wrapper produces the rowboat parts and dimensions, satisfies the shared model laws and refuses a nonpositive draft, while `boatSeatCases.ts` checks the rowboat thwart spacing and oarlocks.

# src/models/vehicles/water/AutoMovieArchetypeScenicShip.ts#AutoMovieArchetypeScenicShip.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Factory `AutoMovieArchetypeScenicShip.create` delegates to `createScenicShipArchetype`, returning an `IAutoMovieModelDeclaration` with scenic ship kind profiles, hull-loft, rail-path, post, fitting, bench, sail, oar, site and mass records for the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Helper `createScenicShipArchetype` maps the chosen oared, square-sail or wheelhouse ship profile directly into plain declaration records, leaving hull lofting, placement, contact frames and mass to the model compiler.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeScenicShip.create` builds the oared, square-sail and wheelhouse scenic ships with their decks, boarding gaps, helms and rower benches; `scenicShipCases.ts` checks the public case promises under the shared model laws, and `waterCraftModels.test.ts` checks that only the oared ship seats four rowers a side.
