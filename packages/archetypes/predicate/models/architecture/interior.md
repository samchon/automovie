# src/models/architecture/interior/AutoMovieArchetypeAppliance.ts#AutoMovieArchetypeAppliance.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createApplianceArchetype` declares the appliance family's dimensions, parts, connections, joints, fragments, sites, materials and mass properties and delegates drawing, derivation and compilation to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeAppliance.create` path through `createApplianceArchetype` reaches only genuine model-compiler services and keeps no hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeAppliance.create` dispatches refrigerator, cooker, microwave and washing-machine kinds with their bands and refusals; `archetypeFamilies.test.ts` tests each `AutoMovieArchetypeAppliance/<kind>` export and `archetypeKinds.test.ts` refuses a dimension belonging only to another kind, while `applianceCases.ts` checks the microwave's fixed door refusing a 30-degree state, the refrigerator door's 90-degree travel and swing by its width, the range cooktop zones and oven-door placement, and the washing-machine door's 160-degree travel.

# src/models/architecture/interior/AutoMovieArchetypeBathtub.ts#AutoMovieArchetypeBathtub.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createBathtubArchetype` declares the bathtub family's dimensions, parts, connections, sites, materials and mass properties and delegates drawing, derivation and compilation to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeBathtub.create` path through `createBathtubArchetype` reaches only genuine model-compiler services and keeps no hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeBathtub.create` builds the alcove bath with rim, edge, top, bottom, seat and backrest contacts; `plumbingCases.ts`'s "plumbing-bathtub-alcove" checks the 60 in length, 14 in rim and rim ledge running the full length, and `archetypeFamilies.test.ts` plus `archetypeKinds.test.ts` check its default, band extrema, kind refusals and shared model laws.

# src/models/architecture/interior/AutoMovieArchetypeBeerTap.ts#AutoMovieArchetypeBeerTap.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createBeerTap` declares the beer-tap family's dimensions, parts, connections, joints, fragments, sites, materials and mass properties and delegates drawing, derivation and compilation to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeBeerTap.create` path through `createBeerTap` reaches only genuine model-compiler services and keeps no hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeBeerTap.create` builds the tower, base, column, head and spouts; `plumbingCases.ts`'s "plumbing-beer-tap" checks the Perlick tower height, base, column and head sizes, spout spacing and lever-to-spout rise, and `archetypeFamilies.test.ts` checks default, band extrema and refusals.

# src/models/architecture/interior/AutoMovieArchetypeControl.ts#AutoMovieArchetypeControl.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createControlArchetype` declares the control family's dimensions, parts, connections, joints, fragments, sites, materials and mass properties and delegates drawing, derivation and compilation to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeControl.create` path through `createControlArchetype` reaches only genuine model-compiler services and keeps no hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeControl.create` builds a ball lever or selector dial at a panel height; `mountedFixtureCases.ts`'s "control-lever-80" checks its knob and shaft positions, ball size and mass and "control-selector-dial" checks the proud dial, 45-degree travel each way and mass, while `archetypeFamilies.test.ts` checks both export forms' default, bands and refusals.

# src/models/architecture/interior/AutoMovieArchetypeMachine.ts#AutoMovieArchetypeMachine.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createMachineArchetype` replays the selected machine kind through its family declarations of dimensions, parts, connections, joints, fragments, sites, materials and mass properties over the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeMachine.create` path through `createMachineArchetype` reaches only genuine model-compiler services and keeps no hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeMachine.create` dispatches vending machine, pay station and ATM kinds; `AutoMovieArchetypeMachine.test.ts` checks the pay station and vending machine wrappers match the machine factory and satisfy shared model laws with negative-mass refusals, `atmModels.test.ts` checks the ATM screen face and 15 in diagonal, `archetypeFamilies.test.ts` checks each kind's export, and `archetypeKinds.test.ts` refuses dimensions of another kind.

# src/models/architecture/interior/AutoMovieArchetypeMicrowave.ts#AutoMovieArchetypeMicrowave.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createMicrowaveArchetype` declares the microwave family's dimensions, parts, connections, joints, fragments, sites, materials and mass properties and delegates drawing, derivation and compilation to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeMicrowave.create` path through `createMicrowaveArchetype` reaches only genuine model-compiler services and keeps no hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeMicrowave.create` builds the countertop microwave with its fixed untraveled door, floor and top contacts and cavity dimensions; `applianceCases.ts`'s "appliance-microwave-door-shut" refuses a 30-degree door state, and `archetypeFamilies.test.ts` checks its default, band extrema and refusals.

# src/models/architecture/interior/AutoMovieArchetypeMirror.ts#AutoMovieArchetypeMirror.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createMirrorArchetype` declares the mirror family's dimensions, parts, connections, sites, materials and mass properties and delegates drawing, derivation and compilation to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeMirror.create` path through `createMirrorArchetype` reaches only genuine model-compiler services and keeps no hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeMirror.create` builds wall and cheval mirrors; `mountedFixtureCases.ts`'s "mirror-wall" checks the glass bottom at 40 in and face 3/4 in off the wall and "mirror-cheval" checks its 0.52 by 1.67 by 0.52 m extents, while `AutoMovieArchetypeEnvironment.support.test.ts` checks a wall-related mirror hangs on its wall and floats 0.1 m off by coordinates, and `archetypeFamilies.test.ts` checks default, bands and refusals.

# src/models/architecture/interior/AutoMovieArchetypeRange.ts#AutoMovieArchetypeRange.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createRangeArchetype` declares the range family's dimensions, parts, connections, joints, fragments, sites, materials and mass properties and delegates drawing, derivation and compilation to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeRange.create` path through `createRangeArchetype` reaches only genuine model-compiler services and keeps no hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeRange.create` builds the freestanding cooker with a four-zone hob, oven door and plinth; `AutoMovieArchetypeRange.test.ts` checks each zone a pan landing at the hob height and the whole top for two heights and seeds, `applianceCases.ts`'s "appliance-range-cooktop" checks each zone inside the cooktop, the oven door atop the plinth, handle proud of the door and top at the stated height, and `archetypeFamilies.test.ts` checks default, bands and refusals.

# src/models/architecture/interior/AutoMovieArchetypeRefrigerator.ts#AutoMovieArchetypeRefrigerator.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createRefrigeratorArchetype` declares the refrigerator family's dimensions, parts, connections, joints, fragments, sites, materials and mass properties and delegates drawing, derivation and compilation to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeRefrigerator.create` path through `createRefrigeratorArchetype` reaches only genuine model-compiler services and keeps no hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeRefrigerator.create` builds the fridge-freezer with hinged fridge and freezer doors, handles and shelves; `applianceCases.ts`'s "appliance-refrigerator-door" checks the 90-degree fridge door and its swing by the door width, `AutoMovieArchetypeRefrigerator.test.ts` checks the opened door's hinge edge on the +X side, its handle swinging out with it and the freezer door staying shut, and `archetypeFamilies.test.ts` checks default, bands and refusals.

# src/models/architecture/interior/AutoMovieArchetypeSanitary.ts#AutoMovieArchetypeSanitary.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createSanitaryArchetype` replays the selected sanitary kind through its family declarations of dimensions, parts, connections, sites, materials and mass properties over the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeSanitary.create` path through `createSanitaryArchetype` reaches only genuine model-compiler services and keeps no hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeSanitary.create` dispatches washbasin, toilet, bathtub and shower kinds; `plumbingCases.ts` checks each kind's fixture promises, `archetypeFamilies.test.ts` exercises each `AutoMovieArchetypeSanitary/<kind>` export's default, bands and refusals, and `archetypeKinds.test.ts` refuses dimensions belonging to another kind.

# src/models/architecture/interior/AutoMovieArchetypeShower.ts#AutoMovieArchetypeShower.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createShowerArchetype` declares the shower family's dimensions, parts, connections, sites, materials and mass properties and delegates drawing, derivation and compilation to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeShower.create` path through `createShowerArchetype` reaches only genuine model-compiler services and keeps no hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeShower.create` builds the transfer shower with tray, threshold, entry, seat and valve contacts; `plumbingCases.ts`'s "plumbing-shower-valve" checks the 150-degree valve travel and "plumbing-shower-valve-past-hot" refuses a 151-degree state, while `archetypeFamilies.test.ts` checks default, bands and refusals.

# src/models/architecture/interior/AutoMovieArchetypeTap.ts#AutoMovieArchetypeTap.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createTapArchetype` declares the tap family's dimensions, parts, connections, joints, fragments, sites, materials and mass properties and delegates drawing, derivation and compilation to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeTap.create` path through `createTapArchetype` reaches only genuine model-compiler services and keeps no hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeTap.create` builds the tap with a lever turn it publishes as `TURN`, a construction estimate no source states, and reach and outlet limits; `plumbingCases.ts`'s "plumbing-tap-lever-quarter-turn" checks that the lever turns the published `TURN`, the body standing to the tap's `height`, the spout reaching its `reach` with its underside at the `outlet` height, and the water leaving at the spout's lower lip one spout radius inside its tip, and "plumbing-tap-reach-past-grohe" refuses a reach past its limit, while `archetypeFamilies.test.ts` checks default, bands and refusals.

# src/models/architecture/interior/AutoMovieArchetypeToilet.ts#AutoMovieArchetypeToilet.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createToiletArchetype` declares the toilet family's dimensions, parts, connections, sites, materials and mass properties and delegates drawing, derivation and compilation to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeToilet.create` path through `createToiletArchetype` reaches only genuine model-compiler services and keeps no hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeToilet.create` builds the close-coupled toilet with seat and lid hinge; `plumbingCases.ts`'s "plumbing-toilet-lid-down" checks the lowered lid on the seat ring at seat height and reaching the toilet length, and `archetypeFamilies.test.ts` checks default, bands and refusals.

# src/models/architecture/interior/AutoMovieArchetypeVendingMachine.ts#AutoMovieArchetypeVendingMachine.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createVendingMachineArchetype` declares the vending-machine family's dimensions, parts, connections, joints, fragments, sites, materials and mass properties and delegates drawing, derivation and compilation to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeVendingMachine.create` path through `createVendingMachineArchetype` reaches only genuine model-compiler services and keeps no hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeVendingMachine.create` builds the snack vending machine; `AutoMovieArchetypeMachine.test.ts` checks its result matches `AutoMovieArchetypeMachine.create` for the vendingMachine kind, satisfies shared model laws and refuses negative mass, `AutoMovieArchetypeVendingMachine.test.ts` checks the Crane Merchant 4 and 6 at the brochure's 895 and 1180 mm widths, 1830 mm height and 813 mm depth with the front and side contacts on their faces, and `archetypeFamilies.test.ts` checks default, bands and refusals.

# src/models/architecture/interior/AutoMovieArchetypeWashbasin.ts#AutoMovieArchetypeWashbasin.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createWashbasinArchetype` declares the washbasin family's dimensions, parts, connections, sites, materials and mass properties and delegates drawing, derivation and compilation to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeWashbasin.create` path through `createWashbasinArchetype` reaches only genuine model-compiler services and keeps no hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeWashbasin.create` builds the pedestal washbasin with mixer tap, lift lever, bowl and rim; `plumbingCases.ts`'s "plumbing-washbasin-mixer" checks 50-degree mixer turns each way and 39-degree lift travel, and `archetypeFamilies.test.ts` checks default, bands and refusals.

# src/models/architecture/interior/AutoMovieArchetypeWashingMachine.ts#AutoMovieArchetypeWashingMachine.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createWashingMachineArchetype` declares the washing-machine family's dimensions, parts, connections, joints, fragments, sites, materials and mass properties and delegates drawing, derivation and compilation to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeWashingMachine.create` path through `createWashingMachineArchetype` reaches only genuine model-compiler services and keeps no hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeWashingMachine.create` builds the front-loading washer with door, drum aperture, load opening and seat; `applianceCases.ts`'s "appliance-washing-machine-door" checks the 160-degree door travel and the hinge on the door ring's -X edge, "appliance-washing-machine-door-square" checks that the door opened 90 degrees stands out by its own width, and `archetypeFamilies.test.ts` checks default, bands and refusals.
