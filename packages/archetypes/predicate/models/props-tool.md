# src/models/props/tool/AutoMovieArchetypeBroom.ts#AutoMovieArchetypeBroom.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeBroom.create` only returns `createBroomArchetype(params, seed)`; the producer path declares the broom family's dimensions, parts, connections, sites, physics and own formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeBroom.create` reaches only `createBroomArchetype` and its declaration/data helpers plus genuine model-compiler services; no renamed or moved calculation appears on that path.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeBroom.create` builds an upright broom whose head sweeps the floor. `swungCases.ts` case "swung-broom" checks that the broom rests at height zero, stands as tall as its `length` dimension, sweeps a 30 cm width, and has its sweeping face at the origin; that the face sweeps the head's full width; and that the shaft site spans the bare shaft from the head's top to the shaft's end.

# src/models/props/tool/AutoMovieArchetypeCraftTool.ts#AutoMovieArchetypeCraftTool.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeCraftTool.create` forwards directly to `createCraftTool(params)`; that producer declares the craft-tool family's dimensions, parts, connections, sites, physics and own formulas for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeCraftTool.create` has no body work beyond `createCraftTool(params)`; every helper on its producer route is declaration data or a genuine model-compiler service, never a hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeCraftTool.create` builds a paintbrush, conductor's baton, sewing needle or knitting needle running from its butt to its working tip. `craftCases.ts` cases "craft-paintbrush", "craft-baton", "craft-needle" and "craft-knitting-needle" check that each tool reaches its `length` dimension from butt to tip. They check that its grip sits at the middle of its held run, 12, 4, 1 and 10 cm long, and that the knitting needle's stitch lies 2 cm short of the tip, one radius up.

# src/models/props/tool/AutoMovieArchetypeFishingRod.ts#AutoMovieArchetypeFishingRod.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeFishingRod.create` delegates to `createFishingRodArchetype(params, seed)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeFishingRod.create`, the path through `createFishingRodArchetype(params, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeFishingRod.create` builds an upright fishing rod held at its butt. `implementCases.ts` case "implement-fishing-rod" checks that the rod spans its `length` dimension upward, that its tip stands that length above the origin, and that its grip is 6 cm up from the butt.

# src/models/props/tool/AutoMovieArchetypeFoldingKnife.ts#AutoMovieArchetypeFoldingKnife.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeFoldingKnife.create` evaluates `createFoldingKnifeArchetype(params)`; its producer supplies the folding-knife declaration and the model compiler computes geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeFoldingKnife.create`, the `createFoldingKnifeArchetype(params)` delegation leads only to family declaration data and genuine model-compiler services; no helper renames or hides an old family calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeFoldingKnife.create` builds a folding knife whose blade turns out of its handle. `workshopCases.ts` case "workshop-folding-knife" checks that the blade hinge travels its full 180 degrees and that the power grip closes across the 22 mm handle.

# src/models/props/tool/AutoMovieArchetypeForestAxe.ts#AutoMovieArchetypeForestAxe.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeForestAxe.create` only returns `createForestAxeArchetype(params, seed)`; the producer path declares the forest-axe dimensions, head and shaft parts, connection, sites, mass shares and own formulas, while the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeForestAxe.create` reaches only `createForestAxeArchetype` and its declaration/data helpers plus genuine model-compiler services; no moved or hidden calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeForestAxe.create` builds an upright forest axe whose head strikes forward. `workshopCases.ts` case "workshop-forest-axe" checks that the axe drawn from seed 2 rests at height zero, spans its `length` dimension upward, and that its striking face looks out along +Z.

# src/models/props/tool/AutoMovieArchetypeHammer.ts#AutoMovieArchetypeHammer.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeHammer.create` forwards directly to `createHammerArchetype(params, seed)`; that producer declares the hammer family's dimensions, parts, connections, sites, physics and own formulas for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeHammer.create` has no body work beyond `createHammerArchetype(params, seed)`; the producer path consists of declaration and cited data helpers plus genuine model-compiler services, with no hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeHammer.create` builds an upright hammer with a power grip near its butt. `swungCases.ts` case "swung-hammer" checks that the hammer rests at height zero and stands as tall as its `length` dimension, that the head sits across the handle's top and outweighs the handle, and that the striking face lies on the head's +Z end looking out along +Z. `AutoMovieArchetypeTool.test.ts` checks that the tool selector's `hammer` kind builds the same body from seeds 1 and 7.

# src/models/props/tool/AutoMovieArchetypeHandSaw.ts#AutoMovieArchetypeHandSaw.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeHandSaw.create` delegates to `createHandSawArchetype(params, seed)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeHandSaw.create`, the path through `createHandSawArchetype(params, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeHandSaw.create` builds an upright hand saw whose blade runs up from its heel grip. `workshopCases.ts` case "workshop-hand-saw" checks that the blade's top is the saw's `length` dimension above the floor and that the blade spans its `blade` dimension upward; that the grip sits at the middle of the heel below the blade and closes round the `gripDiameter`; that both heel cheeks reach the blade's root; and that the tooth line lies on the blade's +Z edge, looks out along +Z and runs the `blade` length.

# src/models/props/tool/AutoMovieArchetypeLongTool.ts#AutoMovieArchetypeLongTool.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeLongTool.create` evaluates `createLongToolArchetype(params, seed)`; its producer dispatches by implement kind and supplies the selected family declaration for the model compiler to resolve.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeLongTool.create`, the `createLongToolArchetype(params, seed)` route holds kind dispatch, long-implement declaration data and genuine model-compiler services only; no helper renames or hides an old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeLongTool.create` selects a broom, mop, shovel, axe, fishing rod, gun crew's implement or thrower by `kind`. `AutoMovieArchetypeLongTool.test.ts` checks that every kind, at seeds 1 and 7, builds the same measured body as its own family, and that every kind's banded dimension at twice its maximum is refused with a finding naming it. `workshopCases.ts` case "workshop-long-tool-broom" checks that the selected broom rests at height zero and spans its length upward.

# src/models/props/tool/AutoMovieArchetypeMop.ts#AutoMovieArchetypeMop.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeMop.create` only returns `createMopArchetype(params, seed)`; the producer path declares the mop family's dimensions, parts, connections, joints, sites, physics and own formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeMop.create` reaches only `createMopArchetype` and its declaration/data helpers plus genuine model-compiler services; no moved or hidden calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeMop.create` builds an upright mop held at two places on its shaft. `workshopCases.ts` case "workshop-mop" checks that the mop rests at height zero, spans its `length` dimension upward, and that its upper hand place is at least 10 cm above its lower.

# src/models/props/tool/AutoMovieArchetypeRake.ts#AutoMovieArchetypeRake.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeRake.create` forwards directly to `createRakeArchetype(params, seed)`; that producer declares the rake family's dimensions, parts, connections, sites, physics and own formulas for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeRake.create` has no body work beyond `createRakeArchetype(params, seed)`; the producer path consists of declaration and cited data helpers plus genuine model-compiler services, with no hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeRake.create` builds a garden rake or a hoe on a long handle. `workshopCases.ts` case "workshop-garden-rake" checks that the rake rests at height zero, spans its `length` dimension upward, and that its head spans its `width` dimension, with the tines' working face looking out along +Z across the head's width. Case "workshop-hoe" checks that the hoe's handle reaches its length above the floor and that its tines span its width.

# src/models/props/tool/AutoMovieArchetypeScissors.ts#AutoMovieArchetypeScissors.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeScissors.create` delegates to `createScissorsArchetype(params)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeScissors.create`, the path through `createScissorsArchetype(params)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeScissors.create` builds a pair of scissors lying along +Z with their blades forward. `pocketCases.ts` case "pocket-scissors" checks that the scissors span their `length` dimension along z and that their tip lies the `blade` dimension forward from the origin.

# src/models/props/tool/AutoMovieArchetypeScrewdriver.ts#AutoMovieArchetypeScrewdriver.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeScrewdriver.create` evaluates `createScrewdriverArchetype(params, seed)`; its producer supplies the screwdriver declaration and the model compiler computes geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeScrewdriver.create`, the `createScrewdriverArchetype(params, seed)` delegation leads only to family declaration data and genuine model-compiler services; no helper renames or hides an old family calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeScrewdriver.create` builds an upright screwdriver gripped round its handle. `workshopCases.ts` case "workshop-screwdriver" checks that the screwdriver rests at height zero and spans its `length` dimension upward, that the shank rises from the handle's top, and that the working face sits at the tip, the `length` up, pointing out along +Y. `AutoMovieArchetypeTool.test.ts` checks that the tool selector's `screwdriver` kind builds the same body from seeds 1 and 7.

# src/models/props/tool/AutoMovieArchetypeShavingRazor.ts#AutoMovieArchetypeShavingRazor.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeShavingRazor.create` only returns `createShavingRazorArchetype(params, seed)`; the producer path declares the shaving-razor dimensions, parts, connections, sites, physics and own formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeShavingRazor.create` reaches only `createShavingRazorArchetype` and its declaration/data helpers plus genuine model-compiler services; no moved or hidden calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeShavingRazor.create` builds a cartridge razor of a read model. `workshopCases.ts` case "workshop-shaving-razor" checks that the Edwin Jagger model spans its `length` dimension along z, and that its cartridge's working surface is 40 by 15 mm and points up. `AutoMovieArchetypeCareItem.test.ts` checks that the care-item selector's `razor` kind builds the same body from seeds 1 and 7.

# src/models/props/tool/AutoMovieArchetypeShovel.ts#AutoMovieArchetypeShovel.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeShovel.create` forwards directly to `createShovelArchetype(params, seed)`; that producer declares the shovel family's dimensions, parts, connections, sites, physics and own formulas for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeShovel.create` has no body work beyond `createShovelArchetype(params, seed)`; the producer path consists of declaration and cited data helpers plus genuine model-compiler services, with no hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeShovel.create` builds an upright shovel standing on its blade's cutting edge. `handheldCases.ts` case "handheld-shovel" checks that the shovel rests at height zero, has its cutting edge at the origin, and is as long as its `length` dimension; that the blade stands on the ground; that the yoke rises from the shaft's end to the grip bar's underside; and that the hand holds the D grip across the bar's length, closing round the `shaftDiameter`. Case "handheld-shovel-negative-shaft-refused" checks that a -0.03 m shaft diameter is refused.

# src/models/props/tool/AutoMovieArchetypeSpinningRod.ts#AutoMovieArchetypeSpinningRod.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeSpinningRod.create` delegates to `createSpinningRodArchetype(params, seed)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeSpinningRod.create`, the path through `createSpinningRodArchetype(params, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeSpinningRod.create` builds an upright spinning rod gripped round its handle. `workshopCases.ts` case "workshop-spinning-rod" checks that the rod drawn from seed 2 rests at height zero, spans its `length` dimension upward, has its tip that length above the butt, and that its grip closes round the 25 mm handle.

# src/models/props/tool/AutoMovieArchetypeStageHammerProp.ts#AutoMovieArchetypeStageHammerProp.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeStageHammerProp.create` evaluates `createStageHammerPropArchetype(params, seed)`; its producer supplies the hammer-prop declaration and the model compiler computes geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeStageHammerProp.create`, the `createStageHammerPropArchetype(params, seed)` delegation leads only to family declaration data and genuine model-compiler services; no helper renames or hides an old family calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeStageHammerProp.create` builds a padded stage hammer whose block strikes sideways. `workshopCases.ts` case "workshop-stage-hammer-prop" checks that a 1.2 m prop rests at height zero, spans its `height` dimension upward, and that its padded block's face looks out along +X.

# src/models/props/tool/AutoMovieArchetypeTableKnife.ts#AutoMovieArchetypeTableKnife.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeTableKnife.create` only returns `createTableKnifeArchetype(params, seed)`; the producer path declares the table-knife dimensions, parts, connections, sites, physics and own formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeTableKnife.create` reaches only `createTableKnifeArchetype` and its declaration/data helpers plus genuine model-compiler services; no moved or hidden calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeTableKnife.create` builds an upright table knife held by its handle. `textileCases.ts` case "textile-table-knife" checks that the knife rests at height zero and spans its `length` dimension upward, that the blade runs its `blade` length up from the handle's top, and that the cutting edge lies on the blade's +Z edge at its middle, looks out along +Z and runs the `blade` length. `AutoMovieArchetypeTool.test.ts` checks that the tool selector's `knife` kind builds the same body from seeds 1 and 7.

# src/models/props/tool/AutoMovieArchetypeTool.ts#AutoMovieArchetypeTool.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeTool.create` forwards directly to `createToolArchetype(params, seed)`; that producer dispatches by tool kind to its declaration and lets the model compiler compute the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeTool.create` has no body work beyond `createToolArchetype(params, seed)`; the dispatch and tool declaration helpers reach only data and genuine model-compiler services, with no hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeTool.create` selects a hammer, hand saw, screwdriver, spoon, fork, ladle, table knife or priming wire by `kind`. `AutoMovieArchetypeTool.test.ts` checks that every kind, at seeds 1 and 7, builds the same measured body as its own family, and that every kind's banded dimension at twice its maximum is refused with a finding naming it. `workshopCases.ts` case "workshop-tool-dispatch-hammer" checks that the selected hammer rests at height zero and spans its length upward.