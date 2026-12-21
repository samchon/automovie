# src/models/props/household/AutoMovieArchetypeAshtray.ts#AutoMovieArchetypeAshtray.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createDishArchetype` declares the ashtray family's dish dimensions, parts, connections, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeAshtray.create` path through `createDishArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeAshtray.create` builds a catalogue ashtray with a supported inside floor under its rim. `householdCases.ts` case "household-ashtray" builds the `harris` model and checks that it spans its diameter across and stands its height tall, that the rim stands at the rim height, and that the inside floor stands above the base and below the rim. `AutoMovieArchetypeVessel.test.ts` checks that `AutoMovieArchetypeVessel.create({ kind: "ashtray" })` builds the same body from seeds 1 and 7.

# src/models/props/household/AutoMovieArchetypeBook.ts#AutoMovieArchetypeBook.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createBookArchetype` declares the book family's dimensions, parts, connections, joints, fragments, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeBook.create` path through `createBookArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeBook.create` builds a book whose front cover and leaf turn on the spine. `AutoMovieArchetypeBook.test.ts` checks that the covers and one leaf close into the drawn thickness with the leaf between them, and that the front cover and leaf hinge on the -X spine and turn from the +X edge. `householdCases.ts` case "household-book" checks a default closed book 13.3 cm wide, 20.6 cm long and 2.4 cm thick. Case "household-book-overopened-refused" checks that opening the hinge to 181 degrees is refused.

# src/models/props/household/AutoMovieArchetypeCandle.ts#AutoMovieArchetypeCandle.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createCandleArchetype` returns a pure `IAutoMovieModelDeclaration` with required authored `length`, `diameter` and `mass` limits, shaft strut, grip and light sites and wax physics for the model compiler to resolve.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeCandle.create` path through `createCandleArchetype` builds declaration data and ordinary authored arithmetic only, with no provisional band and no eager compiler draw or compile call.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeCandle.create` declares a taper candle with its wick socket at the top. `AutoMovieArchetypeLight.test.ts` checks that the `candle` kind matches `AutoMovieArchetypeLight.create` from seeds 1 and 7 and refuses missing or nonpositive `length`, `diameter` and `mass`. `householdCases.ts` case "household-candle" checks taper height, top wick socket and mid-taper grip once its caller supplies the authored inputs.

# src/models/props/household/AutoMovieArchetypeChopsticks.ts#AutoMovieArchetypeChopsticks.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createChopsticksArchetype` declares the chopsticks family's dimensions, parts, connections, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeChopsticks.create` path through `createChopsticksArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeChopsticks.create` builds a pair of chopsticks whose upper stick closes on the lower. `AutoMovieArchetypeChopsticks.test.ts` checks that the lower stick lies along +Z and is held a third along its length, and that after its whole travel the upper stick's tip closes onto the lower's beside it at the tips socket, and that the index pad's contact lies on the upper stick's surface a third along it, away from the lower stick, riding the pinch hinge, which declares its travel. `pocketCases.ts` case "pocket-chopsticks" checks the lower stick spanning the length and the grip a third along it.

# src/models/props/household/AutoMovieArchetypeCleaning.ts#AutoMovieArchetypeCleaning.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createCleaningArchetype` declares the cleaning family's dimensions, parts, connections, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeCleaning.create` path through `createCleaningArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeCleaning.create` builds a cleaning cloth or sponge that wipes with its underside. `AutoMovieArchetypeCleaning.test.ts` checks that the face points down over the whole pad, and that a cloth is pinched and a sponge squeezed through its thickness at mid-height. `dishCases.ts` cases "dish-cleaning-cloth" and "dish-cleaning-sponge" check each pad resting at height zero across its width, thickness and length, with its face contact at the floor.

# src/models/props/household/AutoMovieArchetypeCloth.ts#AutoMovieArchetypeCloth.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createCloth` declares the cloth family's dimensions, parts, connections, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeCloth.create` path through `createCloth` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeCloth.create` builds a towel, sheet or flag from its catalogue model. `textileCases.ts` cases "textile-towel" and "textile-sheet" check each cloth lying flat across its width, thickness and length, with its front-left and back-right corners at half the width and length either side. Case "textile-flag" checks that the flag rests at height zero and measures its `staffLength` along y.

# src/models/props/household/AutoMovieArchetypeComb.ts#AutoMovieArchetypeComb.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createCombArchetype` declares the comb family's dimensions, parts, connections, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeComb.create` path through `createCombArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeComb.create` builds a comb whose teeth hang under its spine. `AutoMovieArchetypeComb.test.ts` checks that the spine is held sideways along its whole length, and that the comb works with its tooth tips: the face points down at y zero, halfway along. `smallGoodsCases.ts` case "goods-comb" checks that the comb measures its length along z, its width along y and its thickness along x.

# src/models/props/household/AutoMovieArchetypeCookingPot.ts#AutoMovieArchetypeCookingPot.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createCookingPotArchetype` declares the cooking-pot family's dimensions, parts, connections, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeCookingPot.create` path through `createCookingPotArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeCookingPot.create` builds a saucepan with one long grip or a stockpot with two. `tablewareCases.ts` case "tableware-saucepan" checks that the single grip runs 18 cm out from the wall. Case "tableware-stockpot" checks that the two grips mirror each other across the pot. Case "tableware-pot-negative-diameter-refused" checks that a negative diameter is refused.

# src/models/props/household/AutoMovieArchetypeFood.ts#AutoMovieArchetypeFood.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createFoodArchetype` declares the food family's dimensions, parts, connections, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeFood.create` path through `createFoodArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeFood.create` builds a loaf, an apple or a chicken drumstick to bite, tear or grip. `AutoMovieArchetypeFood.test.ts` checks that a loaf splits into two halves at its middle and tears only its +X half away by the tear's travel. It also checks USDA's medium apple, 3 in across with a 15 mm stalk up, and a drumstick gripped on its 30 mm bare +X knuckle. Bites land at the -X end of a loaf or drumstick and on an apple's +Z side, and every kind stays inside its cited dimensions over 200 seeds. `tabletopCases.ts` cases "tabletop-bread", "tabletop-apple" and "tabletop-drumstick" check each resting at height zero.

# src/models/props/household/AutoMovieArchetypeFoodPortion.ts#AutoMovieArchetypeFoodPortion.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createFoodPortionArchetype` declares the food-portion family's dimensions, parts, connections, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeFoodPortion.create` path through `createFoodPortionArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeFoodPortion.create` builds a served portion picked from its top face. `AutoMovieArchetypeFoodPortion.test.ts` checks that each portion rests on its base and is picked from the top face's centre, and that a steak is cut 120 by 80 mm and 20 mm thick. `dishCases.ts` cases "dish-portion-steak", "dish-portion-piece" and "dish-portion-morsel" check each portion's width and height, its top and pick contacts at its height, and its base at the floor.

# src/models/props/household/AutoMovieArchetypeFork.ts#AutoMovieArchetypeFork.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createForkArchetype` declares the fork family's dimensions, parts, connections, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeFork.create` path through `createForkArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeFork.create` builds a table fork that touches food with its tines. `tablewareCases.ts` case "tableware-fork" checks that the fork's contact is at its tines' tip, that the handle runs up to the tines, and that the working face looks out along +Y. Case "tableware-fork-negative-grip-refused" checks that a grip diameter of -0.01 m is refused.

# src/models/props/household/AutoMovieArchetypeLadle.ts#AutoMovieArchetypeLadle.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createLadleArchetype` declares the ladle family's dimensions, parts, connections, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeLadle.create` path through `createLadleArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeLadle.create` builds a ladle with a round bowl on its handle. `tablewareCases.ts` case "tableware-ladle" checks that the bowl is as wide as its diameter, that the handle runs up to the bowl, and that the bowl's face opens along +Z. `AutoMovieArchetypeLadle.test.ts` checks that the unseeded ladle is Rösle's hook ladle, 320 mm overall with a 9 cm bowl at 0.218 kg, the bowl beyond the handle with its far side at the overall length, and that the face sits on the bowl's top opening along +Z while the precision grip faces -Z.

# src/models/props/household/AutoMovieArchetypeLight.ts#AutoMovieArchetypeLight.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createLightArchetype` dispatches by `kind` to the corresponding practical-light declaration producer, returning a pure `IAutoMovieModelDeclaration` for the model compiler to resolve.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeLight.create` path through `createLightArchetype` holds only kind dispatch, cited measurement tables and declaration data, with no eager compiler draw, derive or compile call.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeLight.create` selects the light family by `kind`. `AutoMovieArchetypeLight.test.ts` checks that every kind, at seeds 1 and 7, builds the same measured body as its own family, that every kind's sourced banded dimension at twice its maximum is refused naming it, that missing or nonpositive required inputs are refused independently, and that fire-torch, lantern, standing-lamp and pendant geometry and contacts hold. `lightingCases.ts` cases "lighting-table-lamp", "lighting-floor-lamp", "lighting-pendant" and "lighting-lantern" check each sourced IKEA and Dietz specimen.

# src/models/props/household/AutoMovieArchetypeLight.ts#AutoMovieArchetypeLight.IProducers.candle

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary The `IProducers.candle` signature types the candle declaration factory; it has no body and its target returns a pure `IAutoMovieModelDeclaration` for the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeLight.IProducers.candle` signature adds no call path and hides no calculation; its producer builds declaration data only.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeLight.IProducers.candle` names `AutoMovieArchetypeCandle.create` as the candle's producer. `AutoMovieArchetypeLight.test.ts` checks that `AutoMovieArchetypeLight.create` with `kind: "candle"` builds the same body as that producer from seeds 1 and 7 and refuses missing or nonpositive `length`, `diameter` and `mass`.

# src/models/props/household/AutoMovieArchetypeLight.ts#AutoMovieArchetypeLight.IProducers.fireTorch

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary The `IProducers.fireTorch` signature types the fire-torch declaration factory; it has no body and its target returns a pure `IAutoMovieModelDeclaration` for the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeLight.IProducers.fireTorch` signature adds no call path and hides no calculation; its producer builds declaration data only.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeLight.IProducers.fireTorch` names `AutoMovieArchetypeFireTorch.create` as the fire torch's producer. `AutoMovieArchetypeLight.test.ts` checks that `AutoMovieArchetypeLight.create` with `kind: "fireTorch"` builds the same body as that producer from seeds 1 and 7, refuses missing, nonpositive or oversize `headDiameter` inputs, and keeps the grip clear below the burning head.

# src/models/props/household/AutoMovieArchetypeLight.ts#AutoMovieArchetypeLight.IProducers.pendant

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary The `IProducers.pendant` signature types the pendant-lamp declaration factory; it has no body and its target returns a pure `IAutoMovieModelDeclaration` for the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeLight.IProducers.pendant` signature adds no call path and hides no calculation; its producer builds declaration data only.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeLight.IProducers.pendant` names `AutoMovieArchetypePendantLamp.create` as the pendant lamp's producer. `AutoMovieArchetypeLight.test.ts` checks that `AutoMovieArchetypeLight.create` with `kind: "pendant"` builds the same body as that producer from seeds 1 and 7, refuses out-of-band dimensions and missing or nonpositive `mass`, and points the light socket downward. `lightingCases.ts` case "lighting-pendant" checks the selected pendant's 15 in shade 4 ft 22 in under the hook (IKEA SKURUP).

# src/models/props/household/AutoMovieArchetypeLight.ts#AutoMovieArchetypeLight.IProducers.tableLamp

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary The `IProducers.tableLamp` signature types the standing-lamp declaration factory for table lamps; it has no body and its target returns a pure `IAutoMovieModelDeclaration` for the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeLight.IProducers.tableLamp` signature adds no call path and hides no calculation; its producer builds declaration data only.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeLight.IProducers.tableLamp` names `AutoMovieArchetypeStandingLamp.create` with `kind: "tableLamp"` as the table lamp's producer. `AutoMovieArchetypeLight.test.ts` checks that `AutoMovieArchetypeLight.create` with `kind: "tableLamp"` builds the same body as that producer from seeds 1 and 7, refuses missing or nonpositive `mass`, and applies authored total mass. `lightingCases.ts` case "lighting-table-lamp" checks the selected lamp's height, base, shade and mass.

# src/models/props/household/AutoMovieArchetypeLight.ts#AutoMovieArchetypeLight.IProducers.floorLamp

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary The `IProducers.floorLamp` signature types the standing-lamp declaration factory for floor lamps; it has no body and its target returns a pure `IAutoMovieModelDeclaration` for the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeLight.IProducers.floorLamp` signature adds no call path and hides no calculation; its producer builds declaration data only.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeLight.IProducers.floorLamp` names `AutoMovieArchetypeStandingLamp.create` with `kind: "floorLamp"` as the floor lamp's producer. `AutoMovieArchetypeLight.test.ts` checks that `AutoMovieArchetypeLight.create` with `kind: "floorLamp"` builds the same body as that producer from seeds 1 and 7 and preserves the sourced 0.49 kg RINGSTA shade mass. `lightingCases.ts` case "lighting-floor-lamp" checks the selected lamp's height, base, shade and weight as IKEA gives them.

# src/models/props/household/AutoMovieArchetypeLight.ts#AutoMovieArchetypeLight.IProducers.lantern

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary The `IProducers.lantern` signature types the lantern declaration factory; it has no body and its target returns a pure `IAutoMovieModelDeclaration` for the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeLight.IProducers.lantern` signature adds no call path and hides no calculation; its producer builds declaration data only.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeLight.IProducers.lantern` names `AutoMovieArchetypeLantern.create` as the hurricane lantern's producer. `AutoMovieArchetypeLight.test.ts` checks that `AutoMovieArchetypeLight.create` with `kind: "lantern"` builds the same body as that producer from seeds 1 and 7 and checks authored `fount` and `wire` geometry and refusals. `lightingCases.ts` case "lighting-lantern" checks the selected lantern's 12 in cap, 16 in raised bail and 2 lb weight.

# src/models/props/household/AutoMovieArchetypeLighter.ts#AutoMovieArchetypeLighter.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createLighterArchetype` declares the lighter family's dimensions, parts, connections, joints, fragments, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeLighter.create` path through `createLighterArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeLighter.create` builds a flint lighter thumbed at its wheel. `AutoMovieArchetypeLighter.test.ts` checks that BIC's lighter stands to its read height with the wheel on top of the body, and that the body is gripped over its height while the thumb turns the wheel a quarter turn. `pocketCases.ts` case "pocket-lighter" checks the lighter resting at height zero, spanning its length, with a body as wide as its width and diameter.

# src/models/props/household/AutoMovieArchetypePendantLamp.ts#AutoMovieArchetypePendantLamp.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createPendantLampArchetype` returns a pure `IAutoMovieModelDeclaration` combining the sourced IKEA SKURUP geometry bands with a required authored `mass` limit, cord and shade struts, ceiling hook, grip and downward light socket for the model compiler to resolve.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypePendantLamp.create` path through `createPendantLampArchetype` builds declaration data and ordinary authored arithmetic only, with no unverified density ratio, no provisional mass band and no eager compiler draw or compile call.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypePendantLamp.create` declares a shade hung on a cord from a ceiling hook. `lightingCases.ts` case "lighting-pendant" checks the 15 in shade hanging 4 ft 22 in under the hook, and `AutoMovieArchetypeLight.test.ts` checks downward `light` orientation, kind-selector equality and refusal of missing or nonpositive `mass` and out-of-band dimensions.

# src/models/props/household/AutoMovieArchetypePotteryWheel.ts#AutoMovieArchetypePotteryWheel.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createPotteryWheelArchetype` declares the pottery-wheel family's dimensions, parts, connections, joints, fragments, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypePotteryWheel.create` path through `createPotteryWheelArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypePotteryWheel.create` builds a potter's wheel turning clay on its head. `AutoMovieArchetypePotteryWheel.test.ts` checks that the 300 mm head turns at 450 mm with the clay centred on it, and a wall raised 100 mm between fingers outside and inside its 8 mm thickness. `workshopCases.ts` case "workshop-pottery-wheel" checks the wheel resting at height zero with its head topping at its height.

# src/models/props/household/AutoMovieArchetypeServingTray.ts#AutoMovieArchetypeServingTray.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createServingTrayArchetype` returns an `IAutoMovieModelDeclaration` directly using `drawTray` and `declareTrayWell`, requiring explicit mass and wall thickness; the model compiler computes geometry, connections, contacts and mass properties.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation `AutoMovieArchetypeServingTray.create` reaches only `createServingTrayArchetype`, `drawTray` and `declareTrayWell`, emitting plain declaration nodes and dimension arithmetic with no local draw, derive, compile calls or provisional mass or wall estimates.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The factory `AutoMovieArchetypeServingTray.create` declares a flat serving tray. `carrierCases.ts` case "carrier-serving-tray" checks that the tray rests at height zero and spans its width, height and depth along x, y and z. `AutoMovieArchetypeTray.test.ts` checks parity with `AutoMovieArchetypeTray` and refusal of missing mass or infeasible wall thickness.

# src/models/props/household/AutoMovieArchetypeSpoon.ts#AutoMovieArchetypeSpoon.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createSpoonArchetype` declares the spoon family's dimensions, parts, connections, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeSpoon.create` path through `createSpoonArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeSpoon.create` builds a table spoon. `tablewareCases.ts` case "tableware-spoon" checks a default spoon 15 cm long whose handle runs up to the bowl and whose bowl's face opens along +Z. Case "tableware-spoon-overlong-refused" checks that a 1 m spoon is refused. `AutoMovieArchetypeSpoon.test.ts` checks for seeds 0 to 3 that the bowl's outer rim ends at the drawn length, that the handle runs from the origin up to the bowl at the `gripDiameter`, and that the spoon weighs its `mass`. It checks that the face lies on the bowl's top over its middle facing +Z and that the grip is a precision grip.

# src/models/props/household/AutoMovieArchetypeStandingLamp.ts#AutoMovieArchetypeStandingLamp.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createStandingLampArchetype` returns a pure `IAutoMovieModelDeclaration` combining the sourced IKEA RINGSTA/SKAFTET bands (with required authored `mass` for `tableLamp` and sourced 0.49 kg shade mass for `floorLamp`), base, stem and shade struts, grip and light sites and physics for the model compiler to resolve.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeStandingLamp.create` path through `createStandingLampArchetype` builds declaration data and ordinary authored arithmetic only, with no provisional table shade mass and no eager compiler draw or compile call.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeStandingLamp.create` declares a table or floor lamp with its light socket at the top of the stem. `lightingCases.ts` cases "lighting-table-lamp" and "lighting-floor-lamp" check height, base, shade and mass, and `AutoMovieArchetypeLight.test.ts` checks kind-selector equality, refusal of out-of-band dimensions and missing or nonpositive table-lamp `mass`, authored table-lamp mass and the sourced 0.49 kg floor-lamp shade mass.

# src/models/props/household/AutoMovieArchetypeTableware.ts#AutoMovieArchetypeTableware.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createTablewareArchetype` returns an `IAutoMovieModelDeclaration` directly with catalogued plate and platter figures and saucer bands; the model compiler computes geometry, connections, contacts and mass properties.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation `AutoMovieArchetypeTableware.create` reaches only `createTablewareArchetype` and its draw table, emitting plain declaration nodes and dimension arithmetic with no local draw, derive or compile calls.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The factory `AutoMovieArchetypeTableware.create` declares a plate, platter or saucer. `tabletopCases.ts` cases "tabletop-plate" and "tabletop-saucer" check each resting at height zero with its top at its height, and case "tabletop-platter" checks the 27 cm `serving27` platter with its long side along X. `AutoMovieArchetypeTableware.test.ts` checks catalogued plate and platter variants, saucer dimensions, stacking/rim/underside sites, and refusals of conflicting catalogue overrides, cross-kind dimensions, out-of-band saucer values and unseeded plates.

# src/models/props/household/AutoMovieArchetypeTissue.ts#AutoMovieArchetypeTissue.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createTissueArchetype` declares the tissue family's dimensions, parts, connections, joints, fragments, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeTissue.create` path through `createTissueArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeTissue.create` builds a facial tissue sheet laid flat. `AutoMovieArchetypeTissue.test.ts` checks that the sheet's face covers its whole upper side with a pinch through its middle, and that it keeps a read sheet size of 198 to 210 mm by 203 to 213 mm. `smallGoodsCases.ts` case "goods-tissue" checks the sheet resting at height zero across its width, thickness and length.

# src/models/props/household/AutoMovieArchetypeTray.ts#AutoMovieArchetypeTray.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createTrayArchetype` dispatches to `createServingTrayArchetype` or `createCarryBasketArchetype`, returning an `IAutoMovieModelDeclaration` directly; the model compiler computes geometry, connections, contacts and mass properties.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation `AutoMovieArchetypeTray.create` reaches only the declarative tray and basket builders with no local draw, derive, compile calls or hardcoded thickness, grip, clearance or mass estimates.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The factory `AutoMovieArchetypeTray.create` selects a serving tray or a carry basket by `kind`. `AutoMovieArchetypeTray.test.ts` checks that each kind at seeds 1 and 7 compiles to the same measured body as its dedicated producer, and that missing or impossible mass, wall, grip or clearance values are refused. `containerCases.ts` case "container-tray-smula" checks IKEA's SMULA tray at 520 by 350 by 30 mm, and case "container-basket-handle" checks a RISATORP 42 basket's walls and NIOSH 94-110 hand clearance.

# src/models/props/household/AutoMovieArchetypeTray.ts#AutoMovieArchetypeTray.IProducers.tray

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `IProducers.tray` types the serving-tray declaration producer factory.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation `IProducers.tray` adds no call path and hides no calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Signature `AutoMovieArchetypeTray.IProducers.tray` names `AutoMovieArchetypeServingTray.create`. `AutoMovieArchetypeTray.test.ts` checks parity between `AutoMovieArchetypeTray.create` and `AutoMovieArchetypeServingTray.create` from seeds 1 and 7, and `containerCases.ts` case "container-tray-smula" checks SMULA's 520 mm width.

# src/models/props/household/AutoMovieArchetypeTray.ts#AutoMovieArchetypeTray.IProducers.basket

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `IProducers.basket` types the carry-basket declaration producer factory.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation `IProducers.basket` adds no call path and hides no calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Signature `AutoMovieArchetypeTray.IProducers.basket` names `AutoMovieArchetypeCarryBasket.create`. `AutoMovieArchetypeTray.test.ts` checks parity between `AutoMovieArchetypeTray.create` and `AutoMovieArchetypeCarryBasket.create` from seeds 1 and 7, and `carrierCases.ts` case "carrier-basket-under-bar" checks the basket's walls and carrying bar clearance.

# src/models/props/household/AutoMovieArchetypeUmbrella.ts#AutoMovieArchetypeUmbrella.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createUmbrellaArchetype` declares the umbrella family's dimensions, parts, connections, joints, fragments, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeUmbrella.create` path through `createUmbrellaArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeUmbrella.create` builds a BLUNT umbrella whose ribs open on a runner. `AutoMovieArchetypeUmbrella.test.ts` checks the classic model 840 mm and the exec 955 mm long, a hand closing on the 120 mm handle at the drawn grip diameter, and ribs furled when closed and opening the canopy's full diameter when open. `containerCases.ts` case "container-umbrella-ribs-open" checks each rib opening the maker's 75 degrees at full runner travel, opposite its partner across the shaft. Case "container-umbrella-ribs-furled" checks ribs hanging straight down round the runner below the notch. `canopyCases.ts` case "canopy-umbrella-open" checks rain falling on the canopy at the model's top.