# src/models/props/equipment/AutoMovieArchetypeAxillaryCrutch.ts#AutoMovieArchetypeAxillaryCrutch.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeAxillaryCrutch.create` only returns `createAxillaryCrutchArchetype(params, seed)`; its producer path declares the family's dimensions, parts, connections, joints, sites, physics and own formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeAxillaryCrutch.create` reaches only `createAxillaryCrutchArchetype` and its declaration/data helpers plus genuine model-compiler services; no renamed or moved calculation appears on that path.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeAxillaryCrutch.create` builds an underarm crutch with a pad at its top and a hand grip below. `mobilityCases.ts` case "mobility-axillary-crutch" checks that the crutch stands at height zero and spans its `length` dimension upward. It also checks that the pad is at that length and the grip at the `GRIP` share of it. `AutoMovieArchetypeAxillaryCrutch.test.ts` checks at 45 in and 61 in that the crutch runs from the floor to its length with the pad on top, that the grip lies on the handgrip's axis at the `GRIP` share, that the grip's aperture is the shaft's diameter, and that the tip stands on the floor.

# src/models/props/equipment/AutoMovieArchetypeBanknote.ts#AutoMovieArchetypeBanknote.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeBanknote.create` forwards directly to `createBanknoteArchetype(params)`; that producer declares the family's dimensions, parts, connections, sites, physics and own formulas for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeBanknote.create` has no body work beyond `createBanknoteArchetype(params)`; every helper on its producer route is declaration data or a genuine model-compiler service, never a hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeBanknote.create` builds a flat banknote lying on a table. `tabletopCases.ts` case "tabletop-banknote" checks that the note rests at height zero and spans its `length` along x, its `thickness` along y and its `width` along z. `AutoMovieArchetypeBanknote.test.ts` checks that the US note lies flat and centred, 156 mm along X, 66.3 mm along Z and 0.11 mm thick at 1 g, and that one note's base stacks on another's top face under the given scene id.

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

The `AutoMovieArchetypeChessBoard.create` builds a chess board with a named place on each square. `handheldCases.ts` case "handheld-chess-board" checks that the square board rests at height zero and holds eight 5.5 cm squares across inside its border, a construction estimate no source states, and that e4 lies half a square right of the centre on the white side, with a piece standing on the board's top. It also checks that a1 lies three and a half squares to the left. `AutoMovieArchetypeChessBoard.test.ts` checks that 64 sockets sit on the top face in a centred grid one FIDE square of 5 to 6 cm apart, a1 at -X -Z and h8 at +X +Z, and that the playing surface spans the whole square board with a border ringing the squares.

# src/models/props/equipment/AutoMovieArchetypeChessPiece.ts#AutoMovieArchetypeChessPiece.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeChessPiece.create` forwards directly to `createChessPieceArchetype(params)`; that producer declares the family's dimensions, parts, connections, sites, physics and own formulas for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeChessPiece.create` has no body work beyond `createChessPieceArchetype(params)`; the producer path consists of declaration and cited data helpers plus genuine model-compiler services, with no hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeChessPiece.create` builds a chess piece of a given `kind`. `tabletopCases.ts` cases "tabletop-chess-king" and "tabletop-chess-pawn" check that a king and a pawn each rest at height zero and stand their own `height` dimension tall. `AutoMovieArchetypeChessPiece.test.ts` checks that every kind of either side stands at FIDE's height on a base 40 to 50 percent of it, the base being the widest part with its socket on the floor, and that the grip pinches a queen below the head.

# src/models/props/equipment/AutoMovieArchetypeChoppingBlock.ts#AutoMovieArchetypeChoppingBlock.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeChoppingBlock.create` delegates to `createChoppingBlockArchetype(params, seed)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeChoppingBlock.create`, the path through `createChoppingBlockArchetype(params, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeChoppingBlock.create` builds a round chopping block. `pocketCases.ts` case "pocket-chopping-block" checks that the block rests at height zero, stands its `height` dimension tall and spans twice its `radius` dimension across. `AutoMovieArchetypeChoppingBlock.test.ts` checks for seeds 0 to 2 that the round stands on the floor with its top surface covering the whole cut face, that an in-band radius is kept, and that a radius past the band's top is refused on its axis.

# src/models/props/equipment/AutoMovieArchetypeCigarette.ts#AutoMovieArchetypeCigarette.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeCigarette.create` evaluates `createCigaretteArchetype(params, seed)`; its producer supplies the family declaration and the model compiler computes geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeCigarette.create`, the `createCigaretteArchetype(params, seed)` delegation leads only to family declaration data and genuine model-compiler services; no helper renames or hides an old family calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeCigarette.create` builds a filtered cigarette lying along z. `pocketCases.ts` case "pocket-cigarette" checks that it rests at height zero, spans its `length` along z and its `diameter` across, and that its filter spans the `filter` dimension. `AutoMovieArchetypeSmoking.test.ts` checks that the smoking selector's `cigarette` kind builds the same body from seeds 1 and 7. `AutoMovieArchetypeCigarette.test.ts` checks for seeds 0 to 2 that the paper follows the filter, that the mouth sits at the filter's end facing -Z and the flame at the paper's end facing +Z, and that with a 25 mm filter the grip pinches the paper's near half just past it, across the diameter.

# src/models/props/equipment/AutoMovieArchetypeClipboard.ts#AutoMovieArchetypeClipboard.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeClipboard.create` only returns `createClipboardArchetype(params, seed)`; the producer path declares the family's dimensions, parts, connections, sites, physics and own formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeClipboard.create` reaches only `createClipboardArchetype` and its declaration/data helpers plus genuine model-compiler services; no moved or hidden calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeClipboard.create` builds a clipboard held at its near edge. `personalCases.ts` case "personal-clipboard" checks that the board rests at height zero, spans its `width`, `thickness` and `length` along x, y and z, and has its grip at the near edge. `AutoMovieArchetypeStationery.test.ts` checks that the stationery selector's `clipboard` kind builds the same body from seeds 1 and 7. `AutoMovieArchetypeClipboard.test.ts` sweeps 200 seeds and checks the measured width, length, thickness at the pinch and weight against Esselte's 56055 and 604037. It checks for seeds 0 to 2 that the board lies on Y zero with its pinch across the far edge through its thickness and its face on top, and for both models and seeds 1 to 3 that the face lies flat on the board's own surface, its normal up and its top toward model -Z.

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

The `AutoMovieArchetypeCrutch.create` builds a forearm crutch with a cuff above its hand grip. `mobilityCases.ts` case "mobility-forearm-crutch" checks that the crutch stands at height zero, that its grip is at its `height` dimension, and that its forearm cuff stands at least 15 cm above the grip. `AutoMovieArchetypeCrutch.test.ts` checks at 29.8, 34 and 38 in that the 4.25 in power grip round 1.5 in sits at the height with the cuff's middle and circular opening 9 in above it and the tip on the floor, that the half cuff closes behind the arm symmetric about the shaft, and that 40 in is refused on its height.

# src/models/props/equipment/AutoMovieArchetypeCyclingHelmet.ts#AutoMovieArchetypeCyclingHelmet.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeCyclingHelmet.create` evaluates `createCyclingHelmetArchetype(params, seed)`; its producer supplies the helmet loft declaration and the model compiler computes geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeCyclingHelmet.create`, the `createCyclingHelmetArchetype(params, seed)` delegation leads only to helmet declaration data and genuine model-compiler services; no helper renames or hides an old family calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeCyclingHelmet.create` builds a cycling helmet worn on the head and held by both hands. `divingCases.ts` case "gear-cycling-helmet" checks that the shell spans its `width`, `height` and `depth`, and that the wear place lies on the shell's underside. It also checks that the two hand places on either side of the shell are at least 10 cm apart and mirror each other across the midline, and `AutoMovieArchetypeWearable.test.ts` checks the wearable selector's `helmet` kind against it.

# src/models/props/equipment/AutoMovieArchetypeDie.ts#AutoMovieArchetypeDie.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeDie.create` only returns `createDieArchetype(params)`; the producer path declares the die family's dimensions, parts, sites, physics and own formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeDie.create` reaches only `createDieArchetype` and its declaration/data helpers plus genuine model-compiler services; no moved or hidden calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeDie.create` builds a 16 mm die. `handheldCases.ts` case "handheld-die" checks that the die rests at height zero, is 16 mm wide, high and deep, and that another die stacks on its upper face 16 mm up. `AutoMovieArchetypeDie.test.ts` checks that the cube of the cited common 1.6 cm side is centred in X and Z on Y zero, with its top socket on the upper face and a grip across the cube.

# src/models/props/equipment/AutoMovieArchetypeDiveMask.ts#AutoMovieArchetypeDiveMask.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeDiveMask.create` forwards directly to `createDiveMaskArchetype(params, seed)`; that producer declares the dive-mask family's dimensions, parts, connections, sites, physics and own formulas for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeDiveMask.create` has no body work beyond `createDiveMaskArchetype(params, seed)`; the producer path consists of declaration and cited data helpers plus genuine model-compiler services, with no hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeDiveMask.create` builds a dive mask whose strap passes both sides of its lens. `divingCases.ts` case "gear-dive-mask" checks that the lens spans the mask's `width`, that the mask spans its `height`, and that the strap reaches at least the lens's width, how far past it being a construction estimate no source states. It also checks that its wear place lies behind the lens and in front of the strap round the head.

# src/models/props/equipment/AutoMovieArchetypeEasel.ts#AutoMovieArchetypeEasel.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeEasel.create` delegates to `createEaselArchetype(params)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeEasel.create`, the path through `createEaselArchetype(params)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeEasel.create` builds a standing easel that holds a canvas. `smallGoodsCases.ts` case "goods-easel" checks that the easel rests at height zero and that its canvas is centred its `centre` dimension above the floor. `AutoMovieArchetypeEasel.test.ts` checks that the canvas of its `width` and `height` rests on the ledge with its whole painted face toward -Z, X along +X, and that both legs stand on the floor beside the canvas and above it.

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

The `AutoMovieArchetypeFireExtinguisher.create` builds a standing fire extinguisher with a head on its cylinder. `pocketCases.ts` case "pocket-fire-extinguisher" checks that it rests at height zero, that its cylinder spans its `diameter`, and that nothing on the head rises above its `height` dimension. `AutoMovieArchetypeFireExtinguisher.test.ts` checks that the power grip sits at the middle of the carry handle and the lever it squeezes together, closing round the pair, that Buckeye's 4 1/4 in cylinder stands within 16 3/8 in with the nozzle ahead of the cylinder discharging along +Z, and that the lever tip behind the valve rides the lever while the ring off the pin's end rides the pin pulled along +X.

# src/models/props/equipment/AutoMovieArchetypeFireTorch.ts#AutoMovieArchetypeFireTorch.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeFireTorch.create` forwards directly to `createFireTorchArchetype(params, seed)`; that producer returns a pure `IAutoMovieModelDeclaration` with required authored `length`, `diameter`, `headDiameter` and `mass` limits, shaft and head struts, sites and physics for the model compiler to resolve.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeFireTorch.create` has no body work beyond `createFireTorchArchetype(params, seed)`; the producer path builds declaration data and ordinary authored arithmetic only, with no eager compiler draw, derive or compile call.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeFireTorch.create` declares a hand-held fire torch with a burning head above the gripped shaft. `AutoMovieArchetypeLight.test.ts` checks that the light selector's `fireTorch` kind builds the same body from seeds 1 and 7, that missing, nonpositive or oversize `headDiameter` inputs are refused, and that the grip spans the clear shaft below the burning head with the upward `light` socket at the head's top. `furnishingCases.ts` case "furnishing-fire-torch" checks overall length and head diameter once its caller supplies the authored inputs.

# src/models/props/equipment/AutoMovieArchetypeGamingChip.ts#AutoMovieArchetypeGamingChip.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeGamingChip.create` delegates to `createGamingChipArchetype(params)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeGamingChip.create`, the path through `createGamingChipArchetype(params)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeGamingChip.create` builds a round gaming chip lying flat. `tabletopCases.ts` case "tabletop-gaming-chip" checks that the chip rests at height zero, spans its `diameter` across and its `thickness` up. `AutoMovieArchetypeGamingChip.test.ts` checks a centred chip of the cited 10 g, its `diameter` across and its `thickness` thick, pinched across its diameter, with its top socket one thickness up so chips stack face to face.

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

The `AutoMovieArchetypeHoseLine.create` builds a fire hose line held at its nozzle and backed up along its run. `implementCases.ts` case "implement-hose-line" checks that the tip lies the line's `length` forward. It checks that, back from the tip, the bail comes first, then the nozzle hand, then the backup hand. `AutoMovieArchetypeHoseLine.test.ts` checks that the line runs its `length` along +Z from the origin toward the nozzle that ends it under the default id, the hose wrapping its `bore`, that the nozzle hold starts at the nozzle's rear and ends clear behind the bail, which swings its bar and carries the bail tip, and that the line bends at the nozzle hold, the backup riding the bend behind the nozzle on the run round the hose.

# src/models/props/equipment/AutoMovieArchetypeInfant.ts#AutoMovieArchetypeInfant.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeInfant.create` delegates to `createInfantArchetype(params, seed)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeInfant.create`, the path through `createInfantArchetype(params, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeInfant.create` builds a swaddled infant to be carried. `workshopCases.ts` case "workshop-swaddled-infant" checks that the infant rests at height zero, spans its `length`, and that its head spans the `head` dimension. `AutoMovieArchetypeInfant.test.ts` checks at two sizes that the head sits on the bundle with its contact at its middle and the whole as long as given, and that the seat cradles under the bundle across its depth while the nape and back lie on its -Z side and the mouth on the head's front.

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

The body of `AutoMovieArchetypeLantern.create` forwards directly to `createLanternArchetype(params, seed)`; that producer returns a pure `IAutoMovieModelDeclaration` combining the sourced Dietz bands with required authored `fount` and `wire` limits, lantern constraints, parts, sites and physics for the model compiler to resolve.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeLantern.create` has no body work beyond `createLanternArchetype(params, seed)`; the producer path builds declaration data and ordinary authored arithmetic only, with no provisional dimension table and no eager compiler draw, derive or compile call.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeLantern.create` declares a hurricane lantern carried by its raised bail. `lightingCases.ts` case "lighting-lantern" checks the 12 in cap, 16 in raised bail, 5 1/4 in fount, 5 1/2 by 2 13/16 in globe and 2 lb weight. `AutoMovieArchetypeLight.test.ts` checks that the light selector's `lantern` kind builds the same body from seeds 1 and 7, that missing, nonpositive or geometrically impossible `fount` and `wire` values are refused, and that changing `fount` and `wire` moves the burner height, globe base and bail grip aperture.

# src/models/props/equipment/AutoMovieArchetypeLipstick.ts#AutoMovieArchetypeLipstick.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeLipstick.create` delegates to `createLipstickArchetype(params, seed)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeLipstick.create`, the path through `createLipstickArchetype(params, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeLipstick.create` builds a lipstick tube lying along z. `personalCases.ts` case "personal-lipstick" checks that it rests at height zero and spans its `width` along x and its `length` along z. `AutoMovieArchetypeCareItem.test.ts` checks that the care-item selector's `lipstick` kind builds the same body from seeds 1 and 7. `AutoMovieArchetypeLipstick.test.ts` checks for seeds 0 to 2 that a bullet shorter and slimmer than the case runs out of its far end with the face at its tip along +Z, and that the grip pinches the case over its whole length.

# src/models/props/equipment/AutoMovieArchetypeLongCane.ts#AutoMovieArchetypeLongCane.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeLongCane.create` evaluates `createLongCaneArchetype(params, seed)`; its producer supplies the long-cane declaration and the model compiler computes geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeLongCane.create`, the `createLongCaneArchetype(params, seed)` delegation leads only to family declaration data and genuine model-compiler services; no helper renames or hides an old family calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeLongCane.create` builds a long white cane gripped at its top. `mobilityCases.ts` case "mobility-long-cane" checks that the cane stands at height zero, spans its `length` dimension upward, and that its grip is half the `GRIP` length below the top. `AutoMovieArchetypeLongCane.test.ts` checks at 36, 48 and 60 in that the grip closes round the middle of the handle topping the length over its whole run, and that the red foot rises from the floor tip to the white shaft.

# src/models/props/equipment/AutoMovieArchetypeLure.ts#AutoMovieArchetypeLure.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeLure.create` only returns `createLureArchetype(params, seed)`; the producer path declares the lure family's dimensions, parts, connections, joints, sites, physics and own formulas as data for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeLure.create` reaches only `createLureArchetype` and its declaration/data helpers plus genuine model-compiler services; no moved or hidden calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeLure.create` builds a fishing lure with a line eye at its nose. `implementCases.ts` case "implement-lure" checks that the eye lies half the lure's `length` forward of its origin. `AutoMovieArchetypeLure.test.ts` checks for seeds 0 to 2 that the body spans its `length` along +Z about the origin and that the eye sits at its +Z nose, half the length out, facing +Z.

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

Calling `AutoMovieArchetypeNecklace.create` evaluates `createNecklaceArchetype(params, seed)`, returning an `IAutoMovieModelDeclaration` whose `draw.laws` binds `semiDepth` to the compiler's `ellipse-complement` measure law alongside the loop, pendant, sites and physics for the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeNecklace.create`, the `createNecklaceArchetype(params, seed)` path emits only declaration data and `ellipse-complement` law descriptors; the model compiler resolves the ellipse semi-axis, loop geometry, contacts and mass with no moved family calculation on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeNecklace.create` builds a chain necklace with a pendant at the loop's front. `personalCases.ts` case "personal-necklace" checks that the pendant hangs on the midline at the loop's front, and that the chain's thread runs between its `breadth` dimension and 3 mm more. `AutoMovieArchetypeNecklace.test.ts` checks that the loop's Ramanujan perimeter is the given length at 26, 28 and 30 in, deeper than wide exactly when longer than the breadth's circle, that the back sits at the origin with the holds at the `CLASP` angle round the ellipse and the pendant past the loop's front, that a saved short chain restores as a shallow wide loop with its id and figures, and that the straight pieces drawing the loop shorten the perimeter by under 0.4 percent, a fineness no source states.

# src/models/props/equipment/AutoMovieArchetypePalette.ts#AutoMovieArchetypePalette.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypePalette.create` only returns `createPaletteArchetype(params)`; the producer path declares the palette family's dimensions, parts, connections, sites, physics and own formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypePalette.create` reaches only `createPaletteArchetype` and its declaration/data helpers plus genuine model-compiler services; no moved or hidden calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypePalette.create` builds a painter's palette, a sewing cloth or a ceremonial ribbon as a flat held sheet. `personalCases.ts` cases "personal-palette", "personal-sewing-cloth" and "personal-ceremonial-ribbon" check that each kind spans its `width` along x and its `depth` along z. The palette case also checks that the thumb holds the board in from its edge, inside the band the working face leaves. `AutoMovieArchetypePalette.test.ts` checks for every kind that the hold takes the sheet from below inside that held band at its -X edge through its thickness, and that the working face covers the rest of the top, flush with the +X edge.

# src/models/props/equipment/AutoMovieArchetypePaper.ts#AutoMovieArchetypePaper.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypePaper.create` forwards directly to `createPaperArchetype(params, seed)`; that producer dispatches sheet or folded-map declaration data and lets the model compiler compute the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypePaper.create` has no body work beyond `createPaperArchetype(params, seed)`; every helper on its producer route is declaration data or a genuine model-compiler service, never a hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypePaper.create` builds a sheet of paper or a folded map. `smallGoodsCases.ts` case "goods-paper-sheet" checks that a sheet rests at height zero, spans its `width`, `thickness` and `length` along x, y and z, and is pinched inside its near edge, short of its middle, the inset being a construction estimate no source states. Case "goods-folded-map-overopened-refused" checks that a map's fold opened to 181 degrees is refused. `AutoMovieArchetypePaper.test.ts` sweeps 200 seeds and checks a folded map's measured width, length, thickness at the pinch and weight against Michelin's folded map, lying on Y zero with its pinch across the far edge. It checks that a sheet's face lies flat on its own surface with its top toward -Z, and that a folded map's face rides the fold hinge that turns the panel, keeping its place and reading frame on the panel at 45, 90 and 180 degrees.

# src/models/props/equipment/AutoMovieArchetypePen.ts#AutoMovieArchetypePen.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypePen.create` delegates to `createPenArchetype(params, seed)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypePen.create`, the path through `createPenArchetype(params, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypePen.create` builds a pen lying along z that writes at its far end. `tabletopCases.ts` case "tabletop-pen" checks that the pen spans its `length` along z and that it writes that length from its origin. `AutoMovieArchetypeStationery.test.ts` checks that the stationery selector's `pen` kind builds the same body from seeds 1 and 7. `AutoMovieArchetypePen.test.ts` checks for seeds 0 to 2 that the face sits at the barrel's +Z end facing +Z and the grip pinches behind it on the barrel's front half across the barrel, and for seeds 0 to 9 that the pen lies on Y zero at the BIC Cristal's 144.5 to 149 mm.

# src/models/props/equipment/AutoMovieArchetypePlayingCard.ts#AutoMovieArchetypePlayingCard.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypePlayingCard.create` evaluates `createPlayingCardArchetype(params)`; its producer supplies the playing-card declaration and the model compiler computes geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypePlayingCard.create`, the `createPlayingCardArchetype(params)` delegation leads only to family declaration data and genuine model-compiler services; no helper renames or hides an old family calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypePlayingCard.create` builds a poker-size playing card. `handheldCases.ts` case "handheld-playing-card" checks that the card rests at height zero, is 63.5 mm wide and 88.9 mm long, and that another card stacks on its upper face, its thickness being a construction estimate no source states.

# src/models/props/equipment/AutoMovieArchetypeScubaSet.ts#AutoMovieArchetypeScubaSet.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeScubaSet.create` only returns `createScubaSetArchetype(params, seed)`; the producer path declares the scuba-set dimensions, parts, connections, joints, sites, physics and own formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeScubaSet.create` reaches only `createScubaSetArchetype` and its declaration/data helpers plus genuine model-compiler services; no moved or hidden calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeScubaSet.create` builds a scuba cylinder worn on the back with its regulator. `divingCases.ts` case "gear-scuba-set" checks that the cylinder spans its `length` upward and its `diameter` across, that its wear place lies on the jacket's back face, and that the regulator lies above the cylinder's mid-length, how far above being a construction estimate no source states.

# src/models/props/equipment/AutoMovieArchetypeSledgehammer.ts#AutoMovieArchetypeSledgehammer.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeSledgehammer.create` forwards directly to `createSledgehammerArchetype(params, seed)`; that producer draws the sledgehammer or pickaxe figures under the mass-constraint law and declares parts, connections, sites and physics for the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeSledgehammer.create` has no body work beyond `createSledgehammerArchetype(params, seed)`; the producer path consists of declaration and cited data helpers plus genuine model-compiler services, with no hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeSledgehammer.create` builds a two-handed sledgehammer or pickaxe standing on its head with the handle up. `implementCases.ts` cases "implement-sledgehammer" and "implement-pickaxe" check that each spans its `length` upward with its striking face at the head's mid-height. They check that a 0.9 m sledgehammer's face lies half its `head` out along z and a pickaxe's face at its head's forward end. Case "implement-sledgehammer-whole-as-light-as-its-head-refused" checks that a sledgehammer whose whole is fixed at its 4.5 kg head's weight is refused, since the whole weighs at least its head and its hickory handle. `AutoMovieArchetypeSledgehammer.test.ts` sweeps 200 seeds and checks that the measured length, head, head weight and whole weight cover the stated `BANDS`, and that every handle weighs at least a hickory bar of its own measured volume. It checks that a 0.9 m sledgehammer fixed at 4.6 kg with a 4.5 kg head is refused on the law that joins its mass, head mass and length, while 5.5 kg is admitted. It checks that a given 0.2 m head strikes with its whole +Z face at the face's middle, facing +Z with +X up, that the two-hand shaft holds the handle above the head round the handle, and that a pickaxe strikes with a point narrower than its head at the head's forward end.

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

The `AutoMovieArchetypeSnorkel.create` builds a snorkel whose tube rises beside the head. `divingCases.ts` case "gear-snorkel" checks that the snorkel's top is its `length` dimension up, plumb over the barrel, and that the barrel stands clear beside the mouth, how far being a construction estimate no source states. `AutoMovieArchetypeSnorkel.test.ts` checks for seeds 0 to 2 that the barrel rises from the mouthpiece's level to the top opening capping it, and that the snorkel is worn at the mouthpiece's open end at the origin with the mouthpiece reaching the barrel's foot.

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

The `AutoMovieArchetypeToothbrush.create` builds a toothbrush lying along z. `pocketCases.ts` case "pocket-toothbrush" checks that it rests at height zero and spans its `length` along z and its `width` along x. `AutoMovieArchetypeCareItem.test.ts` checks that the care-item selector's `toothbrush` kind builds the same body from seeds 1 and 7. `AutoMovieArchetypeToothbrush.test.ts` checks for seeds 0 to 2 that the handle ends in a head shorter than itself and as wide as itself, with the bristle face on the head's top.

# src/models/props/equipment/AutoMovieArchetypeTorch.ts#AutoMovieArchetypeTorch.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeTorch.create` only returns `createTorchArchetype(params, seed)`; the producer path returns a pure `IAutoMovieModelDeclaration` combining Maglite catalogue figures with required authored `headLength`, `switchOffset` and `switchTravel` limits, switch-on-barrel constraint, parts, button joint, sites and physics for the model compiler to resolve.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeTorch.create` reaches only `createTorchArchetype` and its cited catalogue data; it contains no estimated head or switch constants and no eager compiler draw, derive or compile call.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeTorch.create` declares a Maglite D-cell flashlight of a selected or seeded model. `lightingCases.ts` cases "lighting-torch-two-cell" and "lighting-torch-three-cell" check the 254 mm / 674 g and 313 mm / 856 g models with the 57 mm head. `AutoMovieArchetypeTorch.test.ts` checks barrel and head placement, power grip, upward lens and inward `+Z` switch for both models, response to authored `headLength`, `switchOffset` and `switchTravel`, and refusal of missing, nonpositive, out-of-range, catalogue-overridden and unseeded inputs.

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