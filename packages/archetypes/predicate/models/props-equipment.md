# src/models/props/equipment/AutoMovieArchetypeAxillaryCrutch.ts#AutoMovieArchetypeAxillaryCrutch.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeAxillaryCrutch.create` only returns `createAxillaryCrutchArchetype(params, seed)`; its producer path declares the family's dimensions, parts, connections, joints, sites, physics and own formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeAxillaryCrutch.create` reaches only `createAxillaryCrutchArchetype` and its declaration/data helpers plus genuine model-compiler services; no renamed or moved calculation appears on that path.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeAxillaryCrutch.create` builds an underarm crutch with a pad at its top and a hand grip below. `mobilityCases.ts` case "mobility-axillary-crutch" checks that the crutch stands at height zero and spans its `length` dimension upward. It also checks that the pad is at that length and the grip at the `GRIP` share of it.

# src/models/props/equipment/AutoMovieArchetypeBanknote.ts#AutoMovieArchetypeBanknote.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeBanknote.create` forwards directly to `createBanknoteArchetype(params)`; that producer declares the family's dimensions, parts, connections, sites, physics and own formulas for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeBanknote.create` has no body work beyond `createBanknoteArchetype(params)`; every helper on its producer route is declaration data or a genuine model-compiler service, never a hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeBanknote.create` builds a flat banknote lying on a table. `tabletopCases.ts` case "tabletop-banknote" checks that the note rests at height zero and spans its `length` along x, its `thickness` along y and its `width` along z.

# src/models/props/equipment/AutoMovieArchetypeCane.ts#AutoMovieArchetypeCane.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeCane.create` delegates to `createCaneArchetype(params, seed)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeCane.create`, the path through `createCaneArchetype(params, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeCane.create` builds a walking cane standing on its tip. `mobilityCases.ts` case "mobility-cane" checks that the cane stands at height zero and spans its `height` dimension upward.

# src/models/props/equipment/AutoMovieArchetypeCareItem.ts#AutoMovieArchetypeCareItem.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeCareItem.create` evaluates `createCareItemArchetype(params, seed)`; its producer supplies the family declaration and the model compiler computes geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeCareItem.create`, the `createCareItemArchetype(params, seed)` delegation leads only to family declaration data and genuine model-compiler services; no helper renames or hides an old family calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeCareItem.create` selects a tissue, comb, toothbrush, squeeze tube, razor or lipstick by `kind`. `AutoMovieArchetypeCareItem.test.ts` checks that every kind, at seeds 1 and 7, builds the same measured body as its own family, and that every kind's banded dimension at twice its maximum is refused with a finding naming it. `personalCases.ts` case "personal-care-item-comb" checks that the selected comb spans its length, width and thickness along z, y and x.

# src/models/props/equipment/AutoMovieArchetypeChessBoard.ts#AutoMovieArchetypeChessBoard.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeChessBoard.create` only returns `createChessBoardArchetype(params)`; the producer path declares the family's dimensions, parts, repeats, connections, sites, physics and own formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeChessBoard.create` reaches only `createChessBoardArchetype` and its declaration/data helpers plus genuine model-compiler services; no moved or hidden calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeChessBoard.create` builds a chess board with a named place on each square. `handheldCases.ts` case "handheld-chess-board" checks that the 48 cm square board rests at height zero, and that e4 lies half a square right of the centre on the white side, with a piece standing 15 mm up on it. It also checks that a1 lies three and a half squares to the left.

# src/models/props/equipment/AutoMovieArchetypeChessPiece.ts#AutoMovieArchetypeChessPiece.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeChessPiece.create` forwards directly to `createChessPieceArchetype(params)`; that producer declares the family's dimensions, parts, connections, sites, physics and own formulas for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeChessPiece.create` has no body work beyond `createChessPieceArchetype(params)`; the producer path consists of declaration and cited data helpers plus genuine model-compiler services, with no hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeChessPiece.create` builds a chess piece of a given `kind`. `tabletopCases.ts` cases "tabletop-chess-king" and "tabletop-chess-pawn" check that a king and a pawn each rest at height zero and stand their own `height` dimension tall.

# src/models/props/equipment/AutoMovieArchetypeChoppingBlock.ts#AutoMovieArchetypeChoppingBlock.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeChoppingBlock.create` delegates to `createChoppingBlockArchetype(params, seed)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeChoppingBlock.create`, the path through `createChoppingBlockArchetype(params, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeChoppingBlock.create` builds a round chopping block. `pocketCases.ts` case "pocket-chopping-block" checks that the block rests at height zero, stands its `height` dimension tall and spans twice its `radius` dimension across.

# src/models/props/equipment/AutoMovieArchetypeCigarette.ts#AutoMovieArchetypeCigarette.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeCigarette.create` evaluates `createCigaretteArchetype(params, seed)`; its producer supplies the family declaration and the model compiler computes geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeCigarette.create`, the `createCigaretteArchetype(params, seed)` delegation leads only to family declaration data and genuine model-compiler services; no helper renames or hides an old family calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeCigarette.create` builds a filtered cigarette lying along z. `pocketCases.ts` case "pocket-cigarette" checks that it rests at height zero, spans its `length` along z and its `diameter` across, and that its filter spans the `filter` dimension. `AutoMovieArchetypeSmoking.test.ts` checks that the smoking selector's `cigarette` kind builds the same body from seeds 1 and 7.

# src/models/props/equipment/AutoMovieArchetypeClipboard.ts#AutoMovieArchetypeClipboard.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeClipboard.create` only returns `createClipboardArchetype(params, seed)`; the producer path declares the family's dimensions, parts, connections, sites, physics and own formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeClipboard.create` reaches only `createClipboardArchetype` and its declaration/data helpers plus genuine model-compiler services; no moved or hidden calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeClipboard.create` builds a clipboard held at its near edge. `personalCases.ts` case "personal-clipboard" checks that the board rests at height zero, spans its `width`, `thickness` and `length` along x, y and z, and has its grip at the near edge. `AutoMovieArchetypeStationery.test.ts` checks that the stationery selector's `clipboard` kind builds the same body from seeds 1 and 7.

# src/models/props/equipment/AutoMovieArchetypeCord.ts#AutoMovieArchetypeCord.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeCord.create` forwards directly to `createCord(params, seed)`; that producer declares the cord family's dimensions, parts, connections, sites, physics and own formulas for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeCord.create` has no body work beyond `createCord(params, seed)`; the producer path consists of declaration and cited data helpers plus genuine model-compiler services, with no hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeCord.create` builds a straight rope or lace with a named place at each end. `textileCases.ts` cases "textile-rope" and "textile-lace" check that each cord rests at height zero and spans its `length` along x. They check that its first and second ends lie half that length to either side of the origin, with the first end half the `diameter` up.

# src/models/props/equipment/AutoMovieArchetypeCrutch.ts#AutoMovieArchetypeCrutch.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeCrutch.create` delegates to `createCrutchArchetype(params, seed)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeCrutch.create`, the path through `createCrutchArchetype(params, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeCrutch.create` builds a forearm crutch with a cuff above its hand grip. `mobilityCases.ts` case "mobility-forearm-crutch" checks that the crutch stands at height zero, that its grip is at its `height` dimension, and that its forearm cuff stands at least 15 cm above the grip.

# src/models/props/equipment/AutoMovieArchetypeCyclingHelmet.ts#AutoMovieArchetypeCyclingHelmet.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeCyclingHelmet.create` evaluates `createCyclingHelmetArchetype(params, seed)`; its producer supplies the helmet loft declaration and the model compiler computes geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeCyclingHelmet.create`, the `createCyclingHelmetArchetype(params, seed)` delegation leads only to helmet declaration data and genuine model-compiler services; no helper renames or hides an old family calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeCyclingHelmet.create` builds a cycling helmet worn on the head and held by both hands. `divingCases.ts` case "gear-cycling-helmet" checks that the shell spans its `width`, `height` and `depth`, and that the wear place is 2 cm below its height. It also checks that the two hand places on either side of the shell are at least 10 cm apart, and `AutoMovieArchetypeWearable.test.ts` checks the wearable selector's `helmet` kind against it.

# src/models/props/equipment/AutoMovieArchetypeDie.ts#AutoMovieArchetypeDie.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeDie.create` only returns `createDieArchetype(params)`; the producer path declares the die family's dimensions, parts, sites, physics and own formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeDie.create` reaches only `createDieArchetype` and its declaration/data helpers plus genuine model-compiler services; no moved or hidden calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeDie.create` builds a 16 mm die. `handheldCases.ts` case "handheld-die" checks that the die rests at height zero, is 16 mm wide, high and deep, and that another die stacks on its upper face 16 mm up.

# src/models/props/equipment/AutoMovieArchetypeDiveMask.ts#AutoMovieArchetypeDiveMask.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeDiveMask.create` forwards directly to `createDiveMaskArchetype(params, seed)`; that producer declares the dive-mask family's dimensions, parts, connections, sites, physics and own formulas for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeDiveMask.create` has no body work beyond `createDiveMaskArchetype(params, seed)`; the producer path consists of declaration and cited data helpers plus genuine model-compiler services, with no hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeDiveMask.create` builds a dive mask whose strap passes both sides of its lens. `divingCases.ts` case "gear-dive-mask" checks that the lens spans the mask's `width`, that the mask spans its `height`, and that the strap reaches 4 cm wider than the lens. It also checks that its wear place lies 2 cm along -Z from the origin.

# src/models/props/equipment/AutoMovieArchetypeEasel.ts#AutoMovieArchetypeEasel.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeEasel.create` delegates to `createEaselArchetype(params)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeEasel.create`, the path through `createEaselArchetype(params)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeEasel.create` builds a standing easel that holds a canvas. `smallGoodsCases.ts` case "goods-easel" checks that the easel rests at height zero and that its canvas is centred 1.35 m above the floor.

# src/models/props/equipment/AutoMovieArchetypeFingerRing.ts#AutoMovieArchetypeFingerRing.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeFingerRing.create` evaluates `createFingerRingArchetype(params, seed)`; its producer supplies the finger-ring declaration and the model compiler computes geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeFingerRing.create`, the `createFingerRingArchetype(params, seed)` delegation leads only to family declaration data and genuine model-compiler services; no helper renames or hides an old family calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeFingerRing.create` builds a wire ring sized to a finger's circumference. `personalCases.ts` case "personal-finger-ring" checks that a 2 mm wire's centreline lies half its thickness outside the finger's round, the `circumference` divided by two pi plus 1 mm up.

# src/models/props/equipment/AutoMovieArchetypeFireExtinguisher.ts#AutoMovieArchetypeFireExtinguisher.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeFireExtinguisher.create` only returns `createFireExtinguisherArchetype(params)`; the producer path declares the fixed extinguisher dimensions, parts, connections, joints, sites and physics for the model compiler to compile.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeFireExtinguisher.create` reaches only `createFireExtinguisherArchetype` and its declaration/data helpers plus genuine model-compiler services; no moved or hidden calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeFireExtinguisher.create` builds a standing fire extinguisher with a head on its cylinder. `pocketCases.ts` case "pocket-fire-extinguisher" checks that it rests at height zero, that its cylinder spans its `diameter`, and that nothing on the head rises above its `height` dimension.

# src/models/props/equipment/AutoMovieArchetypeFireTorch.ts#AutoMovieArchetypeFireTorch.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeFireTorch.create` forwards directly to `createFireTorchArchetype(params, seed)`; that producer declares the fire-torch family's dimensions, parts, connections, sites, physics and own formulas for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeFireTorch.create` has no body work beyond `createFireTorchArchetype(params, seed)`; the producer path consists of declaration and cited data helpers plus genuine model-compiler services, with no hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeFireTorch.create` builds a hand-held fire torch with a burning head. `furnishingCases.ts` case "furnishing-fire-torch" checks that the torch spans its `length` upward and that its head spans its `headDiameter`. `AutoMovieArchetypeLight.test.ts` checks that the light selector's `fireTorch` kind builds the same body from seeds 1 and 7.

# src/models/props/equipment/AutoMovieArchetypeGamingChip.ts#AutoMovieArchetypeGamingChip.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeGamingChip.create` delegates to `createGamingChipArchetype(params)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeGamingChip.create`, the path through `createGamingChipArchetype(params)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeGamingChip.create` builds a round gaming chip lying flat. `tabletopCases.ts` case "tabletop-gaming-chip" checks that the chip rests at height zero, spans its `diameter` across and its `thickness` up.

# src/models/props/equipment/AutoMovieArchetypeHandcuffs.ts#AutoMovieArchetypeHandcuffs.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeHandcuffs.create` evaluates `createHandcuffsArchetype(params, seed)`; its producer supplies the handcuff parts, chain line and declarations from its perimeter and chain data and lets the model compiler compute the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeHandcuffs.create`, the `createHandcuffsArchetype(params, seed)` delegation leads only to handcuff declaration data and genuine model-compiler services; no helper renames or hides an old family calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeHandcuffs.create` builds a pair of handcuffs whose single strands swing open. `personalCases.ts` case "personal-handcuffs" checks that the 700C model rests at height zero, spans its `length` along x, and that each cuff's single strand swings through 180 degrees.

# src/models/props/equipment/AutoMovieArchetypeHat.ts#AutoMovieArchetypeHat.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeHat.create` only returns `createHatArchetype(params, seed)`; the producer path declares the hat family's dimensions, parts, connections, sites, physics and own formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeHat.create` reaches only `createHatArchetype` and its declaration/data helpers plus genuine model-compiler services; no moved or hidden calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeHat.create` builds a brimmed hat. `workshopCases.ts` case "workshop-hat" checks that the hat rests at height zero, stands its `height`, that its brim spans its `width`, and that its crown spans its `depth`. `AutoMovieArchetypeWearable.test.ts` checks that the wearable selector's `hat` kind builds the same body from seeds 1 and 7.

# src/models/props/equipment/AutoMovieArchetypeHoseLine.ts#AutoMovieArchetypeHoseLine.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeHoseLine.create` forwards directly to `createHoseLineArchetype(params)`; that producer declares the hose-line family's dimensions, parts, connections, sites, physics and own formulas for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeHoseLine.create` has no body work beyond `createHoseLineArchetype(params)`; the producer path consists of declaration and cited data helpers plus genuine model-compiler services, with no hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeHoseLine.create` builds a fire hose line held at its nozzle and backed up along its run. `implementCases.ts` case "implement-hose-line" checks that the tip lies the line's `length` forward. It checks that the nozzle hand is 20 cm behind the tip, the bail 8 cm behind it, and the backup hand 1.25 m behind it.

# src/models/props/equipment/AutoMovieArchetypeInfant.ts#AutoMovieArchetypeInfant.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeInfant.create` delegates to `createInfantArchetype(params, seed)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeInfant.create`, the path through `createInfantArchetype(params, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeInfant.create` builds a swaddled infant to be carried. `workshopCases.ts` case "workshop-swaddled-infant" checks that the infant rests at height zero, spans its `length`, and that its head spans the `head` dimension.

# src/models/props/equipment/AutoMovieArchetypeInfusionStand.ts#AutoMovieArchetypeInfusionStand.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeInfusionStand.create` evaluates `createInfusionStandArchetype(params, seed)`; its producer supplies the infusion-stand declaration and the model compiler computes geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeInfusionStand.create`, the `createInfusionStandArchetype(params, seed)` delegation leads only to family declaration data and genuine model-compiler services; no helper renames or hides an old family calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeInfusionStand.create` builds a rolling infusion stand with a bag hook at its top. `mobilityCases.ts` case "mobility-infusion-stand" checks that the stand stands at height zero, spans its `height` dimension upward, and that its hook is at that height.

# src/models/props/equipment/AutoMovieArchetypeLaceUpShoe.ts#AutoMovieArchetypeLaceUpShoe.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeLaceUpShoe.create` only returns `createLaceUpShoeArchetype(params, seed)`; the producer path declares the shoe's footprint-scaled boxes, eyelets, sites and physics as data for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeLaceUpShoe.create` reaches only `createLaceUpShoeArchetype` and its declaration/data helpers plus genuine model-compiler services; no moved or hidden calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeLaceUpShoe.create` builds a lace-up shoe resting on its sole. `craftCases.ts` case "craft-lace-up-shoe" checks that a 27 cm shoe rests on its sole with a 27 cm footprint, and that its left and right laces lie at least 5 mm to either side of its midline.

# src/models/props/equipment/AutoMovieArchetypeLantern.ts#AutoMovieArchetypeLantern.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeLantern.create` forwards directly to `createLanternArchetype(params, seed)`; that producer declares the lantern family's dimensions, parts, connections, sites, physics and own formulas for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeLantern.create` has no body work beyond `createLanternArchetype(params, seed)`; the producer path consists of declaration and cited data helpers plus genuine model-compiler services, with no hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeLantern.create` builds a hurricane lantern carried by its bail. `furnishingCases.ts` case "furnishing-hurricane-lantern" checks that the fount, globe and cap span its `overall` dimension upward and that the whole lantern with its bail spans its `bail` dimension. `AutoMovieArchetypeLight.test.ts` checks that the light selector's `lantern` kind builds the same body from seeds 1 and 7.

# src/models/props/equipment/AutoMovieArchetypeLipstick.ts#AutoMovieArchetypeLipstick.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeLipstick.create` delegates to `createLipstickArchetype(params, seed)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeLipstick.create`, the path through `createLipstickArchetype(params, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeLipstick.create` builds a lipstick tube lying along z. `personalCases.ts` case "personal-lipstick" checks that it rests at height zero and spans its `width` along x and its `length` along z. `AutoMovieArchetypeCareItem.test.ts` checks that the care-item selector's `lipstick` kind builds the same body from seeds 1 and 7.

# src/models/props/equipment/AutoMovieArchetypeLongCane.ts#AutoMovieArchetypeLongCane.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeLongCane.create` evaluates `createLongCaneArchetype(params, seed)`; its producer supplies the long-cane declaration and the model compiler computes geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeLongCane.create`, the `createLongCaneArchetype(params, seed)` delegation leads only to family declaration data and genuine model-compiler services; no helper renames or hides an old family calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeLongCane.create` builds a long white cane gripped at its top. `mobilityCases.ts` case "mobility-long-cane" checks that the cane stands at height zero, spans its `length` dimension upward, and that its grip is half the `GRIP` length below the top.

# src/models/props/equipment/AutoMovieArchetypeLure.ts#AutoMovieArchetypeLure.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeLure.create` only returns `createLureArchetype(params, seed)`; the producer path declares the lure family's dimensions, parts, connections, joints, sites, physics and own formulas as data for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeLure.create` reaches only `createLureArchetype` and its declaration/data helpers plus genuine model-compiler services; no moved or hidden calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeLure.create` builds a fishing lure with a line eye at its nose. `implementCases.ts` case "implement-lure" checks that the eye lies half the lure's `length` forward of its origin.

# src/models/props/equipment/AutoMovieArchetypeMedal.ts#AutoMovieArchetypeMedal.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeMedal.create` forwards directly to `createMedalArchetype(params, seed)`; that producer declares the medal family's dimensions, parts, connections, sites, physics and own formulas for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeMedal.create` has no body work beyond `createMedalArchetype(params, seed)`; the producer path consists of declaration and cited data helpers plus genuine model-compiler services, with no hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeMedal.create` builds a medal disc hanging from its ribbon. `personalCases.ts` case "personal-medal" checks that the ribbon spans its `ribbon` dimension and hangs from the origin, that the disc spans its `diameter`, and that the disc meets the ribbon's bottom.

# src/models/props/equipment/AutoMovieArchetypeMobilityAid.ts#AutoMovieArchetypeMobilityAid.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeMobilityAid.create` delegates to `createMobilityAidArchetype(params, seed)`, whose dispatch selects the cane, walker or infusion-stand declaration and lets the model compiler compute geometry, placement, contacts and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeMobilityAid.create`, the path through `createMobilityAidArchetype(params, seed)` contains aid-kind dispatch, declaration helpers and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeMobilityAid.create` selects a cane, walker or infusion stand by `kind`. `AutoMovieArchetypeMobilityAid.test.ts` checks that every kind, at seeds 1 and 7, builds the same measured body as its own family, and that every kind's banded dimension at twice its maximum is refused with a finding naming it. `mobilityCases.ts` case "mobility-dispatch-cane" checks that the selected cane stands at height zero and spans its height.

# src/models/props/equipment/AutoMovieArchetypeNecklace.ts#AutoMovieArchetypeNecklace.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeNecklace.create` evaluates `createNecklaceArchetype(params, seed)`; its producer uses the shared `ellipseSemiAxisRamanujan1` core formula for the ellipse dimension and declares the loop, pendant, sites and physics for the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeNecklace.create`, the `createNecklaceArchetype(params, seed)` path reaches only declaration data, the genuine shared ellipse-axis service and genuine model-compiler services; no moved family calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeNecklace.create` builds a chain necklace with a pendant at the loop's front. `personalCases.ts` case "personal-necklace" checks that the pendant hangs on the midline at the loop's front, and that the chain's thread runs between its `breadth` dimension and 3 mm more.

# src/models/props/equipment/AutoMovieArchetypePalette.ts#AutoMovieArchetypePalette.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypePalette.create` only returns `createPaletteArchetype(params)`; the producer path declares the palette family's dimensions, parts, connections, sites, physics and own formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypePalette.create` reaches only `createPaletteArchetype` and its declaration/data helpers plus genuine model-compiler services; no moved or hidden calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypePalette.create` builds a painter's palette, a sewing cloth or a ceremonial ribbon as a flat held sheet. `personalCases.ts` cases "personal-palette", "personal-sewing-cloth" and "personal-ceremonial-ribbon" check that each kind spans its `width` along x and its `depth` along z. The palette case also checks that the thumb holds the board 4 cm in from its edge.

# src/models/props/equipment/AutoMovieArchetypePaper.ts#AutoMovieArchetypePaper.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypePaper.create` forwards directly to `createPaperArchetype(params, seed)`; that producer dispatches sheet or folded-map declaration data and lets the model compiler compute the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypePaper.create` has no body work beyond `createPaperArchetype(params, seed)`; every helper on its producer route is declaration data or a genuine model-compiler service, never a hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypePaper.create` builds a sheet of paper or a folded map. `smallGoodsCases.ts` case "goods-paper-sheet" checks that a sheet rests at height zero, spans its `width`, `thickness` and `length` along x, y and z, and is pinched 2 cm in from its near edge. Case "goods-folded-map-overopened-refused" checks that a map's fold opened to 181 degrees is refused.

# src/models/props/equipment/AutoMovieArchetypePen.ts#AutoMovieArchetypePen.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypePen.create` delegates to `createPenArchetype(params, seed)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypePen.create`, the path through `createPenArchetype(params, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypePen.create` builds a pen lying along z that writes at its far end. `tabletopCases.ts` case "tabletop-pen" checks that the pen spans its `length` along z and that it writes that length from its origin. `AutoMovieArchetypeStationery.test.ts` checks that the stationery selector's `pen` kind builds the same body from seeds 1 and 7.

# src/models/props/equipment/AutoMovieArchetypePlayingCard.ts#AutoMovieArchetypePlayingCard.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypePlayingCard.create` evaluates `createPlayingCardArchetype(params)`; its producer supplies the playing-card declaration and the model compiler computes geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypePlayingCard.create`, the `createPlayingCardArchetype(params)` delegation leads only to family declaration data and genuine model-compiler services; no helper renames or hides an old family calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypePlayingCard.create` builds a poker-size playing card. `handheldCases.ts` case "handheld-playing-card" checks that the card rests at height zero, is 63.5 mm wide, 0.3 mm thick and 88.9 mm long, and that another card stacks one thickness up.

# src/models/props/equipment/AutoMovieArchetypeScubaSet.ts#AutoMovieArchetypeScubaSet.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeScubaSet.create` only returns `createScubaSetArchetype(params, seed)`; the producer path declares the scuba-set dimensions, parts, connections, joints, sites, physics and own formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeScubaSet.create` reaches only `createScubaSetArchetype` and its declaration/data helpers plus genuine model-compiler services; no moved or hidden calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeScubaSet.create` builds a scuba cylinder worn on the back with its regulator. `divingCases.ts` case "gear-scuba-set" checks that the cylinder spans its `length` upward and its `diameter` across, that its wear place lies 6 cm along -Z from the origin, and that the regulator is 5 cm above the cylinder's mid-length.

# src/models/props/equipment/AutoMovieArchetypeSledgehammer.ts#AutoMovieArchetypeSledgehammer.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeSledgehammer.create` forwards directly to `createSledgehammerArchetype(params, seed)`; that producer draws the sledgehammer or pickaxe figures under the mass-constraint law and declares parts, connections, sites and physics for the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeSledgehammer.create` has no body work beyond `createSledgehammerArchetype(params, seed)`; the producer path consists of declaration and cited data helpers plus genuine model-compiler services, with no hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeSledgehammer.create` builds a two-handed sledgehammer or pickaxe standing on its head with the handle up. `implementCases.ts` cases "implement-sledgehammer" and "implement-pickaxe" check that each spans its `length` upward with its striking face 4 cm up. They check that a 0.9 m sledgehammer's face lies half its `head` out along z and a pickaxe's face 28 cm out. Case "implement-sledgehammer-whole-as-light-as-its-head-refused" checks that a sledgehammer whose whole is fixed at its 4.5 kg head's weight is refused, since the whole weighs at least its head and its hickory handle.

# src/models/props/equipment/AutoMovieArchetypeSmoking.ts#AutoMovieArchetypeSmoking.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeSmoking.create` delegates to `createSmokingArchetype(params, seed)`, whose dispatch selects the smoking-prop declaration and lets the model compiler compute geometry, placement, contacts and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeSmoking.create`, the path through `createSmokingArchetype(params, seed)` contains prop-kind dispatch, declaration helpers and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeSmoking.create` selects a cigarette or a lighter by `kind`. `AutoMovieArchetypeSmoking.test.ts` checks that both kinds, at seeds 1 and 7, build the same measured body as their own families, and that every kind's banded dimension at twice its maximum is refused with a finding naming it. `personalCases.ts` case "personal-smoking-lighter" checks that the selected lighter rests at height zero and that its body spans its width and diameter.

# src/models/props/equipment/AutoMovieArchetypeSnorkel.ts#AutoMovieArchetypeSnorkel.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeSnorkel.create` evaluates `createSnorkelArchetype(params, seed)`; its producer supplies the snorkel declaration and the model compiler computes geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeSnorkel.create`, the `createSnorkelArchetype(params, seed)` delegation leads only to family declaration data and genuine model-compiler services; no helper renames or hides an old family calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeSnorkel.create` builds a snorkel whose tube rises beside the head. `divingCases.ts` case "gear-snorkel" checks that the snorkel's top is its `length` dimension up and 4 cm to the side of the origin.

# src/models/props/equipment/AutoMovieArchetypeSpectacles.ts#AutoMovieArchetypeSpectacles.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeSpectacles.create` only returns `createSpectaclesArchetype(params, seed)`; the producer path declares the spectacles dimensions, lenses, frames, connections, sites, physics and own formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeSpectacles.create` reaches only `createSpectaclesArchetype` and its declaration/data helpers plus genuine model-compiler services; no moved or hidden calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeSpectacles.create` builds a pair of spectacles whose temples run back from the front. `personalCases.ts` case "personal-spectacles" checks that they rest at height zero, span their `width` and `height`, and that the temples run back their `depth` from the front. `AutoMovieArchetypeWearable.test.ts` checks the wearable selector's `spectacles` kind against it.

# src/models/props/equipment/AutoMovieArchetypeStationery.ts#AutoMovieArchetypeStationery.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeStationery.create` forwards directly to `createStationeryArchetype(params, seed)`; that producer dispatches the stationery kind to its declaration and lets the model compiler compute the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeStationery.create` has no body work beyond `createStationeryArchetype(params, seed)`; the dispatch and stationery declaration helpers reach only data and genuine model-compiler services, with no hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeStationery.create` selects a book, sheet of paper, pen, clipboard or folded map by `kind`. `AutoMovieArchetypeStationery.test.ts` checks that every kind, at seeds 1 and 7, builds the same measured body as its own family, with paper and map as the paper family's sheet and folded-map formats. It also checks that every kind's banded dimension at twice its maximum is refused with a finding naming it. `dishCases.ts` cases "dish-stationery-paper" and "dish-stationery-pen" check the selected sheet's width and length and the pen's length.

# src/models/props/equipment/AutoMovieArchetypeSwimFin.ts#AutoMovieArchetypeSwimFin.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeSwimFin.create` delegates to `createSwimFinArchetype(params, seed)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeSwimFin.create`, the path through `createSwimFinArchetype(params, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeSwimFin.create` builds a swim fin whose blade runs on from its foot pocket. `divingCases.ts` case "gear-swim-fin" checks that the blade spans the fin's `width` and `length`, and that the blade begins where the foot pocket ends.

# src/models/props/equipment/AutoMovieArchetypeToothbrush.ts#AutoMovieArchetypeToothbrush.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeToothbrush.create` evaluates `createToothbrushArchetype(params, seed)`; its producer supplies the toothbrush declaration and the model compiler computes geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeToothbrush.create`, the `createToothbrushArchetype(params, seed)` delegation leads only to family declaration data and genuine model-compiler services; no helper renames or hides an old family calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeToothbrush.create` builds a toothbrush lying along z. `pocketCases.ts` case "pocket-toothbrush" checks that it rests at height zero and spans its `length` along z and its `width` along x. `AutoMovieArchetypeCareItem.test.ts` checks that the care-item selector's `toothbrush` kind builds the same body from seeds 1 and 7.

# src/models/props/equipment/AutoMovieArchetypeTorch.ts#AutoMovieArchetypeTorch.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeTorch.create` only returns `createTorchArchetype(params, seed)`; the producer path declares the torch family's dimensions, parts, connections, sites, physics and own formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeTorch.create` reaches only `createTorchArchetype` and its declaration/data helpers plus genuine model-compiler services; no moved or hidden calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeTorch.create` builds a Maglite D-cell torch of a read model. `lightingCases.ts` case "lighting-torch-two-cell" checks that the 2-Cell D LED is 254 mm long, weighs 674 g and has a 57 mm head. Case "lighting-torch-three-cell" checks that the 3-Cell D LED is 313 mm long, weighs 856 g and has the same 57 mm head.

# src/models/props/equipment/AutoMovieArchetypeWalker.ts#AutoMovieArchetypeWalker.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeWalker.create` forwards directly to `createWalkerArchetype(params, seed)`; that producer declares the walker family's dimensions, parts, connections, sites, physics and own formulas for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeWalker.create` has no body work beyond `createWalkerArchetype(params, seed)`; the producer path consists of declaration and cited data helpers plus genuine model-compiler services, with no hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeWalker.create` builds a walking frame held by a grip on each side. `mobilityCases.ts` case "mobility-walker" checks that the walker stands at height zero, spans its `width`, `height` and `depth`, and that its left grip is at least 30 cm to the user's left of its right. Case "mobility-junior-walker" checks the junior model's width and height.

# src/models/props/equipment/AutoMovieArchetypeWearable.ts#AutoMovieArchetypeWearable.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeWearable.create` delegates to `createWearableArchetype(params, seed)`, whose dispatch selects the wearable producer declaration and lets the model compiler compute geometry, placement, contacts and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeWearable.create`, the path through `createWearableArchetype(params, seed)` contains wearable-kind dispatch, declaration helpers and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeWearable.create` selects a watch, hat, spectacles or cycling helmet by `kind`. `AutoMovieArchetypeWearable.test.ts` checks that every kind, at seeds 1 and 7, builds the same measured body as its own family, and that every kind's banded dimension at twice its maximum is refused with a finding naming it. `personalCases.ts` case "personal-wearable-watch" checks that the selected watch rests at height zero with its dial facing up.

# src/models/props/equipment/AutoMovieArchetypeMobilityAid.ts#AutoMovieArchetypeMobilityAid.IProducers.cane

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeMobilityAid.IProducers.cane` is a type-only callable signature for the cane producer; the runtime `PRODUCERS` binding returns `AutoMovieArchetypeCane.create`, which delegates the cane declaration to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeMobilityAid.IProducers.cane` signature contains no function body, and its runtime binding points directly at `AutoMovieArchetypeCane.create`; no calculation is hidden in this interface member.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeMobilityAid.IProducers.cane` names `AutoMovieArchetypeCane.create` as the cane's producer. `AutoMovieArchetypeMobilityAid.test.ts` checks that `AutoMovieArchetypeMobilityAid.create({ kind: "cane" })` builds the same body as that producer from seeds 1 and 7. `mobilityCases.ts` cases "mobility-cane" and "mobility-dispatch-cane" check the same standing height through the producer and the selector.

# src/models/props/equipment/AutoMovieArchetypeMobilityAid.ts#AutoMovieArchetypeMobilityAid.IProducers.walker

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeMobilityAid.IProducers.walker` types the walker producer callback, and the runtime `PRODUCERS` entry returns `AutoMovieArchetypeWalker.create`, which supplies the walker declaration to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeMobilityAid.IProducers.walker` member has no implementation body; its `PRODUCERS` getter only returns `AutoMovieArchetypeWalker.create`, so no calculation path exists in the signature.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeMobilityAid.IProducers.walker` names `AutoMovieArchetypeWalker.create` as the walker's producer. `AutoMovieArchetypeMobilityAid.test.ts` checks that `AutoMovieArchetypeMobilityAid.create({ kind: "walker" })` builds the same body as that producer from seeds 1 and 7. `mobilityCases.ts` case "mobility-walker" checks the producer's grips at least 30 cm apart.

# src/models/props/equipment/AutoMovieArchetypeMobilityAid.ts#AutoMovieArchetypeMobilityAid.IProducers.infusionStand

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeMobilityAid.IProducers.infusionStand` interface member declares the infusion-stand factory signature, while the runtime `PRODUCERS` getter returns `AutoMovieArchetypeInfusionStand.create` and leaves compilation to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeMobilityAid.IProducers.infusionStand` member is callable type metadata only; its runtime value comes from `AutoMovieArchetypeInfusionStand.create`, and no body or hidden calculation belongs to this signature.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeMobilityAid.IProducers.infusionStand` names `AutoMovieArchetypeInfusionStand.create` as the infusion stand's producer. `AutoMovieArchetypeMobilityAid.test.ts` checks that `AutoMovieArchetypeMobilityAid.create({ kind: "infusionStand" })` builds the same body as that producer from seeds 1 and 7. `mobilityCases.ts` case "mobility-infusion-stand" checks the producer's hook at its height.