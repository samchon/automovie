# src/models/props/container/AutoMovieArchetypeBag.ts#AutoMovieArchetypeBag.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createBagArchetype` declares the bag family's dimensions, parts, connections, joints, fragments, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeBag.create` path through `createBagArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeBag.create` builds a suitcase, tote or other bag that carries a load within its limit. `householdCases.ts` case "household-suitcase-cabin" checks a Lufthansa cabin case 55 by 40 by 23 cm with an 11.5 cm top handle leaving a hand 5 cm clear. Case "household-suitcase-drawn-out" checks the drawn-out pull bar at its pull height. Cases "household-suitcase-overloaded-refused" and "household-tote-overloaded-refused" check that a load over the bag's limit, such as 16.1 kg in a tote, is refused. `AutoMovieArchetypeBag.test.ts` checks that seeded briefcases, toolboxes, handbags and duffels keep and span their makers' published body sizes, handbag drop and weights, that every handle bar keeps NIOSH 94-110's 19 to 38 mm grip, that a cased bag's 11.5 cm handle stands 5 cm over the body framed at the bar, and that a handbag's handle tops at its drawn drop.

# src/models/props/container/AutoMovieArchetypeBowl.ts#AutoMovieArchetypeBowl.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createDishArchetype` declares the bowl family's dish dimensions, parts, connections, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeBowl.create` path through `createDishArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeBowl.create` builds a catalogue bowl open at its rim. `containerCases.ts` case "container-bowl" checks that the bowl rests on the floor at y zero, stands its `height` dimension tall, is its `diameter` dimension across, and that the rim's face looks up.

# src/models/props/container/AutoMovieArchetypeBox.ts#AutoMovieArchetypeBox.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createBoxArchetype` declares the box family's dimensions, parts, connections, joints, fragments, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeBox.create` path through `createBoxArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeBox.create` builds a carton lifted by two hand grips. `containerCases.ts` case "container-box-two-hand-grips" builds it with a 10 kg load and checks that the box stands on the floor with its stacking site on top, that the left and right grips sit on opposite side walls a box width apart, and that the front surface is as wide as the box. Cases "container-box-over-lifting-limit" and "container-box-negative-load" check that loads of 25.5 kg and -1 kg are refused. `AutoMovieArchetypeBox.test.ts` checks that a 25 kg load adds exactly to the carton's weight and that loads of 25.5 and -1 kg are refused under `load`, that a plain carton's two-hand grips stand halfway up and along each side wall facing out and span its depth with no handle parts, that asked-for side handles are held at their bars' middles clear of the walls, close round the bar and span the bar between mounts standing on the walls, and that the stacking top covers the whole lid and the front surface stands on the front face as tall as the box.

# src/models/props/container/AutoMovieArchetypeCargoPod.ts#AutoMovieArchetypeCargoPod.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createCargoPodArchetype` declares the cargo-pod family's dimensions, parts, connections, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeCargoPod.create` path through `createCargoPodArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeCargoPod.create` builds a faceted fictional pod with a cap on top and a mount socket under its base. `carrierCases.ts` case "carrier-cargo-pod" checks that, with no parameters, the pod rests at height zero and spans its width, height and depth. `AutoMovieArchetypeScenicContainer.test.ts` checks that the pod carries a `mount` socket that the scenic-container selector's saved pod leaves out.

# src/models/props/container/AutoMovieArchetypeCarryBasket.ts#AutoMovieArchetypeCarryBasket.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createCarryBasketArchetype` returns an `IAutoMovieModelDeclaration` directly using `drawTray` and `declareTrayWell`, requiring explicit mass, wall thickness, grip diameter and handle clearance; the model compiler computes geometry, connections, contacts and mass properties.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation `AutoMovieArchetypeCarryBasket.create` reaches only `createCarryBasketArchetype`, `drawTray` and `declareTrayWell`, emitting plain declaration nodes and dimension arithmetic with no local draw, derive, compile calls or hardcoded thickness, grip or clearance estimates.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The factory `AutoMovieArchetypeCarryBasket.create` declares a basket carried by a bar over its rim. `carrierCases.ts` case "carrier-basket-under-bar" checks that the basket's walls span its depth and that a hand passes between the rim and the carrying bar. `AutoMovieArchetypeTray.test.ts` checks parity with `AutoMovieArchetypeTray` and refusal of missing or infeasible grip, clearance and mass inputs.

# src/models/props/container/AutoMovieArchetypeDrinkware.ts#AutoMovieArchetypeDrinkware.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createDrinkwareArchetype` returns an `IAutoMovieModelDeclaration` directly with kind-scoped bands, stock beer bottle figures, authored limits and geometric fit constraints; the model compiler computes geometry, connections, contacts, fracture fragments and mass properties.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation `AutoMovieArchetypeDrinkware.create` reaches only `createDrinkwareArchetype` and its draw tables, emitting plain declaration nodes and authored dimension arithmetic with no local draw, derive, compile calls or unsourced thickness constants.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The factory `AutoMovieArchetypeDrinkware.create` declares drinking vessels across all seven kinds with grip, lip, stem, neck, mouth and optional breakage declarations. `breakageCases.ts` cases "breakage-beer-bottle-empty", "breakage-beer-bottle-full", "breakage-beer-bottle-undeclared-fill" and "breakage-mug", together with `modelReaders.test.ts`, check fracture thresholds and momentum conservation. `containerCases.ts` cases "container-cup-fill-above-full" and "container-cup-fill-below-empty" check out-of-range fill refusals. `AutoMovieArchetypeDrinkware.test.ts` checks incremental bottle editing, wine-glass foot thickness and stem/lip sites, stock versus specimen beer bottles, mug handle geometry, and refusals of cross-kind, missing and geometrically impossible dimensions.

# src/models/props/container/AutoMovieArchetypeFeedingBottle.ts#AutoMovieArchetypeFeedingBottle.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createFeedingBottleArchetype` declares the feeding-bottle family's dimensions, parts, connections, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeFeedingBottle.create` path through `createFeedingBottleArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeFeedingBottle.create` builds a baby's feeding bottle topped by its teat. `smallGoodsCases.ts` case "goods-feeding-bottle" checks that the bottle rests at height zero, that the teat's tip is at the bottle's height, and that a hand closes round the barrel's whole width, the width being a construction estimate no source states. `AutoMovieArchetypeFeedingBottle.test.ts` checks over three seeds that the teat stands on the barrel, that the grip sits at the barrel's middle along its whole length and round its diameter, and that the teat site is at the teat's tip.

# src/models/props/container/AutoMovieArchetypeLiddedCase.ts#AutoMovieArchetypeLiddedCase.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createLiddedCaseArchetype` declares the lidded-case family's dimensions, parts, connections, joints, fragments, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeLiddedCase.create` path through `createLiddedCaseArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeLiddedCase.create` builds a case whose lid opens about its back edge over what it holds. `AutoMovieArchetypeLiddedCase.test.ts` checks that the case leaves the room its maker states between its boards and opens about its back edge with everything the lid bears. It also checks that the case gives up its load only with the lid up, shuts over what fits, and refuses a size outside its maker's.

# src/models/props/container/AutoMovieArchetypeMoldedCrate.ts#AutoMovieArchetypeMoldedCrate.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createMoldedCrateArchetype` declares the molded-crate family's dimensions, parts, connections, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeMoldedCrate.create` path through `createMoldedCrateArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeMoldedCrate.create` builds a moulded crate with a raised inside floor. `containerCases.ts` case "container-molded-crate" checks that the crate's bottom rests at y zero, that it stands its `height` dimension tall, and that its inside lies on the floor's top, twelve percent of the height up.

# src/models/props/container/AutoMovieArchetypePlankCoffer.ts#AutoMovieArchetypePlankCoffer.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createPlankCofferArchetype` declares the plank-coffer family's dimensions, parts, connections, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypePlankCoffer.create` path through `createPlankCofferArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypePlankCoffer.create` builds a plank coffer. `carrierCases.ts` case "carrier-plank-coffer" checks that, with no parameters, the coffer rests at height zero and spans its width, height and depth along x, y and z.

# src/models/props/container/AutoMovieArchetypePourVessel.ts#AutoMovieArchetypePourVessel.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createPourVesselArchetype` declares the pour-vessel family's dimensions, parts, connections, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypePourVessel.create` path through `createPourVesselArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypePourVessel.create` builds a cup or pitcher that pours from its mouth and is held by a looped handle. `containerCases.ts` cases "container-cup" and "container-pitcher" check that each inside is open from the mouth down to the floor and that a finger passes the handle's loop. `AutoMovieArchetypePourVessel.test.ts` checks that the floor stands on the ground with the wall closed on it and the mouth at the rim, that a pitcher pours over its spout's outer tip at the rim's height, and that each handle is held at mid-height on its bar behind the wall, closes round the bar, spans the clear loop between its stubs, and that each stub meets the bar's axis and reaches into the wall.

# src/models/props/container/AutoMovieArchetypeScenicBasket.ts#AutoMovieArchetypeScenicBasket.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createScenicBasketArchetype` declares the scenic-basket family's dimensions, parts, connections, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeScenicBasket.create` path through `createScenicBasketArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeScenicBasket.create` builds a coil basket or a wooden fish basket. `carrierCases.ts` case "carrier-coil-basket" checks that the coil basket rests at height zero and spans its width, height and depth. Case "carrier-fish-basket" checks that the fish basket rests at height zero and spans its width and height.

# src/models/props/container/AutoMovieArchetypeScenicContainer.ts#AutoMovieArchetypeScenicContainer.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createScenicContainer` replays the selected scenic-container kind through its family declarations of dimensions, parts, connections, sites, materials and mass properties over the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeScenicContainer.create` path through `createScenicContainer` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeScenicContainer.create` selects a scenic container by `kind`, from ancient baskets to a fictional pod. `AutoMovieArchetypeScenicContainer.test.ts` checks that each basket, the coffer and the crate, at seeds 1 and 7, build the same measured body as their own family. It also checks that the saved cargo pod keeps its own family's parts, body, properties and top but leaves out the `mount` socket, and that every kind's banded dimension at twice its maximum is refused. `canopyCases.ts` cases "canopy-container-coil-basket" through "canopy-container-cargo-pod" check each kind's support site from the selector.

# src/models/props/container/AutoMovieArchetypeScenicContainer.ts#AutoMovieArchetypeScenicContainer.IProducers.coilBasket

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary The `IProducers.coilBasket` signature only types the coil-basket producer factory; it has no body and its target family declaration builds over the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeScenicContainer.IProducers.coilBasket` signature adds no call path and hides no calculation; its producer reaches genuine model-compiler services only.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeScenicContainer.IProducers.coilBasket` names `AutoMovieArchetypeScenicBasket.create` with `kind: "coilBasket"` as the coil basket's producer. `AutoMovieArchetypeScenicContainer.test.ts` checks that `AutoMovieArchetypeScenicContainer.create({ kind: "coilBasket" })` builds the same body as that producer from seeds 1 and 7. `carrierCases.ts` case "carrier-coil-basket" checks the producer's basket spanning its width, height and depth.

# src/models/props/container/AutoMovieArchetypeScenicContainer.ts#AutoMovieArchetypeScenicContainer.IProducers.woodenFishBasket

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary The `IProducers.woodenFishBasket` signature only types the wooden-fish-basket producer factory; it has no body and its target family declaration builds over the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeScenicContainer.IProducers.woodenFishBasket` signature adds no call path and hides no calculation; its producer reaches genuine model-compiler services only.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeScenicContainer.IProducers.woodenFishBasket` names `AutoMovieArchetypeScenicBasket.create` with `kind: "woodenFishBasket"` as the fish basket's producer. `AutoMovieArchetypeScenicContainer.test.ts` checks that `AutoMovieArchetypeScenicContainer.create({ kind: "woodenFishBasket" })` builds the same body as that producer from seeds 1 and 7. `carrierCases.ts` case "carrier-fish-basket" checks the producer's basket resting at height zero.

# src/models/props/container/AutoMovieArchetypeScenicContainer.ts#AutoMovieArchetypeScenicContainer.IProducers.plankCoffer

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary The `IProducers.plankCoffer` signature only types the plank-coffer producer factory; it has no body and its target family declaration builds over the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeScenicContainer.IProducers.plankCoffer` signature adds no call path and hides no calculation; its producer reaches genuine model-compiler services only.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeScenicContainer.IProducers.plankCoffer` names `AutoMovieArchetypePlankCoffer.create` as the plank coffer's producer. `AutoMovieArchetypeScenicContainer.test.ts` checks that `AutoMovieArchetypeScenicContainer.create({ kind: "plankCoffer" })` builds the same body as that producer from seeds 1 and 7. `carrierCases.ts` case "carrier-plank-coffer" checks the producer's coffer spanning its width, height and depth.

# src/models/props/container/AutoMovieArchetypeScenicContainer.ts#AutoMovieArchetypeScenicContainer.IProducers.moldedCrate

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary The `IProducers.moldedCrate` signature only types the molded-crate producer factory; it has no body and its target family declaration builds over the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeScenicContainer.IProducers.moldedCrate` signature adds no call path and hides no calculation; its producer reaches genuine model-compiler services only.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeScenicContainer.IProducers.moldedCrate` names `AutoMovieArchetypeMoldedCrate.create` as the moulded crate's producer. `AutoMovieArchetypeScenicContainer.test.ts` checks that `AutoMovieArchetypeScenicContainer.create({ kind: "moldedCrate" })` builds the same body as that producer from seeds 1 and 7. `containerCases.ts` case "container-molded-crate" checks the producer's inside floor twelve percent of the height up.

# src/models/props/container/AutoMovieArchetypeScenicContainer.ts#AutoMovieArchetypeScenicContainer.IProducers.cargoPod

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary The `IProducers.cargoPod` signature only types the cargo-pod producer factory; it has no body and its target family declaration builds over the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeScenicContainer.IProducers.cargoPod` signature adds no call path and hides no calculation; its producer reaches genuine model-compiler services only.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeScenicContainer.IProducers.cargoPod` names `AutoMovieArchetypeCargoPod.create` as the cargo pod's producer. `AutoMovieArchetypeScenicContainer.test.ts` checks that the selector's `cargoPod` kind, at seeds 1 and 7, keeps that producer's parts, body, properties and top but leaves out its `mount` socket. `carrierCases.ts` case "carrier-cargo-pod" checks the producer's pod spanning its width, height and depth.

# src/models/props/container/AutoMovieArchetypeSqueezeTube.ts#AutoMovieArchetypeSqueezeTube.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createSqueezeTubeArchetype` declares the squeeze-tube family's dimensions, parts, connections, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeSqueezeTube.create` path through `createSqueezeTubeArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeSqueezeTube.create` builds a squeeze tube with a twist-off cap. `AutoMovieArchetypeSqueezeTube.test.ts` checks that the Alltub diameter's body carries a 15 mm cap that twists off in two turns, and that the body is squeezed in a power grip over its whole length. `carrierCases.ts` case "carrier-squeeze-tube" checks the tube resting at height zero across its width and length.

# src/models/props/container/AutoMovieArchetypeVase.ts#AutoMovieArchetypeVase.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createVaseArchetype` declares the vase family's dimensions, parts, connections, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeVase.create` path through `createVaseArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeVase.create` builds a vase of a given height and diameter. `containerCases.ts` case "container-vase" checks that its bottom rests at y zero, that it stands the given height and is the given diameter across, and that the rim's face looks up. Cases "container-vase-height-outside-band" and "container-vase-negative-diameter" check that a 0.25 m height and a -0.1 m diameter are refused.

# src/models/props/container/AutoMovieArchetypeVessel.ts#AutoMovieArchetypeVessel.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createVesselArchetype` replays the selected vessel kind through its family declarations of dimensions, parts, connections, sites, materials and mass properties over the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeVessel.create` path through `createVesselArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeVessel.create` selects a bowl, ashtray, saucepan, stockpot or vase by `kind`. `AutoMovieArchetypeVessel.test.ts` checks that every kind, at seeds 1 and 7, builds the same measured body as its own family, and that every kind's banded dimension at twice its maximum is refused with a finding naming it. `dishCases.ts` cases "dish-vessel-ashtray" and "dish-vessel-bowl" check that the saved `harris` ashtray and `sunnyDay18` bowl are the models built, at their catalogue diameters.

# src/models/props/container/AutoMovieArchetypeVessel.ts#AutoMovieArchetypeVessel.IProducers.bowl

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary The `IProducers.bowl` signature only types the bowl producer factory; it has no body and its target family declaration builds over the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeVessel.IProducers.bowl` signature adds no call path and hides no calculation; its producer reaches genuine model-compiler services only.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeVessel.IProducers.bowl` names `AutoMovieArchetypeBowl.create` as the bowl's producer. `AutoMovieArchetypeVessel.test.ts` checks that `AutoMovieArchetypeVessel.create({ kind: "bowl" })` builds the same body as that producer from seeds 1 and 7. `dishCases.ts` case "dish-vessel-bowl" checks the selected `sunnyDay18` bowl at its catalogue diameter.

# src/models/props/container/AutoMovieArchetypeVessel.ts#AutoMovieArchetypeVessel.IProducers.ashtray

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary The `IProducers.ashtray` signature only types the ashtray producer factory; it has no body and its target family declaration builds over the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeVessel.IProducers.ashtray` signature adds no call path and hides no calculation; its producer reaches genuine model-compiler services only.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeVessel.IProducers.ashtray` names `AutoMovieArchetypeAshtray.create` as the ashtray's producer. `AutoMovieArchetypeVessel.test.ts` checks that `AutoMovieArchetypeVessel.create({ kind: "ashtray" })` builds the same body as that producer from seeds 1 and 7. `dishCases.ts` case "dish-vessel-ashtray" checks the selected `harris` ashtray at its catalogue diameter.

# src/models/props/container/AutoMovieArchetypeVessel.ts#AutoMovieArchetypeVessel.IProducers.saucepan

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary The `IProducers.saucepan` signature only types the saucepan producer factory; it has no body and its target family declaration builds over the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeVessel.IProducers.saucepan` signature adds no call path and hides no calculation; its producer reaches genuine model-compiler services only.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeVessel.IProducers.saucepan` names `AutoMovieArchetypeCookingPot.create` with `kind: "saucepan"` as the saucepan's producer. `AutoMovieArchetypeVessel.test.ts` checks that `AutoMovieArchetypeVessel.create({ kind: "saucepan" })` builds the same body as that producer from seeds 1 and 7 and refuses each saucepan band at twice its maximum. `tablewareCases.ts` case "tableware-saucepan" checks the producer's single grip running 18 cm out from the wall.

# src/models/props/container/AutoMovieArchetypeVessel.ts#AutoMovieArchetypeVessel.IProducers.stockpot

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary The `IProducers.stockpot` signature only types the stockpot producer factory; it has no body and its target family declaration builds over the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeVessel.IProducers.stockpot` signature adds no call path and hides no calculation; its producer reaches genuine model-compiler services only.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeVessel.IProducers.stockpot` names `AutoMovieArchetypeCookingPot.create` with `kind: "stockpot"` as the stockpot's producer. `AutoMovieArchetypeVessel.test.ts` checks that `AutoMovieArchetypeVessel.create({ kind: "stockpot" })` builds the same body as that producer from seeds 1 and 7 and refuses each stockpot band at twice its maximum. `tablewareCases.ts` case "tableware-stockpot" checks the producer's two grips mirroring each other across the pot.

# src/models/props/container/AutoMovieArchetypeVessel.ts#AutoMovieArchetypeVessel.IProducers.vase

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary The `IProducers.vase` signature only types the vase producer factory; it has no body and its target family declaration builds over the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeVessel.IProducers.vase` signature adds no call path and hides no calculation; its producer reaches genuine model-compiler services only.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeVessel.IProducers.vase` names `AutoMovieArchetypeVase.create` as the vase's producer. `AutoMovieArchetypeVessel.test.ts` checks that `AutoMovieArchetypeVessel.create({ kind: "vase" })` builds the same body as that producer from seeds 1 and 7 and refuses each vase band at twice its maximum. `containerCases.ts` case "container-vase" checks the producer's upward rim.

# src/models/props/container/AutoMovieArchetypeZipperPouch.ts#AutoMovieArchetypeZipperPouch.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createZipperPouchArchetype` declares the zipper-pouch family's dimensions, parts, connections, joints, fragments, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeZipperPouch.create` path through `createZipperPouchArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeZipperPouch.create` builds a pouch closed by a zipper whose slider rides a 180 mm track. `AutoMovieArchetypeZipperPouch.test.ts` checks that the slider stops against the end stops at both ends of its travel and runs from the stem's foot on the seam's top, and that the top closes between the seam ends with lips that open only once the stem's rear face has passed their far edge. It also checks that the tab is pinched from above and below, off the stem, riding the slider. `carrierCases.ts` cases "carrier-zipper-pouch-shut" and "carrier-zipper-pouch-open" check the pouch resting at height zero with its tab half the zipper's travel behind the pouch's middle when shut and half ahead of it when drawn, the travel being a construction estimate no source states.