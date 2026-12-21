# src/models/props/equipment/AutoMovieArchetypeScenicParadeBanner.ts#AutoMovieArchetypeScenicParadeBanner.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createScenicParadeBannerArchetype` declares the parade-banner family's dimensions, parts, connections, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeScenicParadeBanner.create` path through `createScenicParadeBannerArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeScenicParadeBanner.create` builds the two-pole parade banner with its panel, grips and face contact; `textileCases.ts`'s "textile-parade-banner" checks the resting model, panel extents, pole height, left and right grips on the panel edges closing round the poles, grip apertures and face facing +Z; `AutoMovieArchetypeScenicParadeBanner.test.ts` checks that the face lies upright on the panel's outer face at seeds 1 to 3, that each pole stands grounded on its panel edge and tops the panel, and that each grip spans the pole's bare length from the floor to the panel's underside; `archetypeFamilies.test.ts` checks default, band extrema and refusals.

# src/models/props/equipment/AutoMovieArchetypeScenicStandard.ts#AutoMovieArchetypeScenicStandard.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createScenicStandardArchetype` declares the scenic-standard family's dimensions, parts, connections, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeScenicStandard.create` path through `createScenicStandardArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeScenicStandard.create` builds banner and roundel standards with a shaft, head panel, face and grip; `textileCases.ts`'s "textile-standard-banner" and "textile-standard-roundel" check grounding, overall length, shaft up to the length, head span square across and tall by faceDepth, head ahead of the shaft, face facing +Z and grip aperture equal to the shaft diameter; `AutoMovieArchetypeScenicStandard.test.ts` checks that each kind's face lies upright on the head's outer face at seeds 1 to 3, that the head's back lies on the shaft's front and that the grip spans the shaft's clear length from the floor to the head's underside; `archetypeFamilies.test.ts` checks default, band extrema and refusals.

# src/models/props/equipment/AutoMovieArchetypeStageAtlatl.ts#AutoMovieArchetypeStageAtlatl.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createStageAtlatlArchetype` declares the stage-atlatl family's dimensions, parts, connections, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeStageAtlatl.create` path through `createStageAtlatlArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeStageAtlatl.create` builds the throwing stick from its length and mass; `stageToolCases.ts`'s "stage-atlatl" checks the extent equals the length and the body mass equals the stated mass, while `archetypeFamilies.test.ts` checks default, band extrema and refusals. `AutoMovieArchetypeStageAtlatl.test.ts` checks for seeds 0 to 2 that each drawn atlatl spans its `length` at its `mass` under the given scene id.

# src/models/props/equipment/AutoMovieArchetypeStageBladeProp.ts#AutoMovieArchetypeStageBladeProp.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createStageBladePropArchetype` declares the stage-blade-prop family's dimensions, parts, connections, sites, materials and mass properties over the model compiler; own-dimension formulas remain declarations.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeStageBladeProp.create` path through `createStageBladePropArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeStageBladeProp.create` builds foil, epee, sabre, shinai and longsword blades with grip, point and optional edge contacts; `AutoMovieArchetypeStageProps.test.ts`'s "every blade silhouette rises from its handle end to its stated length with a point and only the cutting forms carry an edge" checks each kind's length extent, handle grip, point surface, edge presence and negative-length refusal, while `archetypeFamilies.test.ts` checks default, band extrema and refusals.

# src/models/props/equipment/AutoMovieArchetypeStageFencingProp.ts#AutoMovieArchetypeStageFencingProp.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createStageBladePropArchetype` declares the stage-fencing-prop family's dimensions, parts, connections, sites, materials and mass properties over the model compiler; own-dimension formulas remain declarations.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeStageFencingProp.create` path through `createStageBladePropArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeStageFencingProp.create` builds foil, epee and sabre fencing props with their point and optional edge contacts; `AutoMovieArchetypeStageProps.test.ts`'s "fencing props keep their point and only the sabre adds its blade edge" checks each kind's stated length, point and edge presence, and `archetypeFamilies.test.ts` checks default, band extrema and refusals.

# src/models/props/equipment/AutoMovieArchetypeStageFittedCarrier.ts#AutoMovieArchetypeStageFittedCarrier.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createStageFittedCarrierArchetype` declares the fitted-carrier family's dimensions, parts, connections, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeStageFittedCarrier.create` path through `createStageFittedCarrierArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeStageFittedCarrier.create` builds the fitted carrier's walls, mouth, seated and opening sockets and belt hook; `AutoMovieArchetypeStageProps.test.ts`'s "a fitted carrier holds a display down the channel with a belt hook facing its wearer" checks the display, mouth and opening heights, downward socket axes, belt hook facing, wall inner faces and zero-display refusal, while `archetypeFamilies.test.ts` checks default, band extrema and refusals.

# src/models/props/equipment/AutoMovieArchetypeStageFootwear.ts#AutoMovieArchetypeStageFootwear.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createStageFootwearArchetype` declares the stage-footwear family's dimensions, parts, connections, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeStageFootwear.create` path through `createStageFootwearArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeStageFootwear.create` builds shoe and sock forms with their sole, cavity walls, heel contacts, opening, wear seat and pull loop; `AutoMovieArchetypeStageFootwear.test.ts` checks each kind's grounded sole, cavity wall extents, wear and heel contacts, opening aperture, pull loop behind the heel, hold position and zero-width refusal, `craftCases.ts`'s "craft-stage-shoe" and "craft-stage-sock" check that the heel seat lies inside the clear length behind the opening's toe end, on the heel holds' line, and that the two heel holds lie at least the cavity's width apart, and `archetypeFamilies.test.ts` checks default, band extrema and refusals.

# src/models/props/equipment/AutoMovieArchetypeStageJacket.ts#AutoMovieArchetypeStageJacket.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createStageJacketArchetype` declares the stage-jacket family's dimensions, parts, connections, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeStageJacket.create` path through `createStageJacketArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeStageJacket.create` builds the open-front jacket's panels, sleeves, collar handles and zip; `AutoMovieArchetypeStageJacket.test.ts` checks the body panels from the sleeve depth to the hem across seeds, each sleeve's clear width and exit centred between its walls, the zip travel moving the pull upward and the closure path spanning the pull's stops, `implementCases.ts`'s "implement-stage-jacket" checks the public case, and `archetypeFamilies.test.ts` checks default, band extrema and refusals.

# src/models/props/equipment/AutoMovieArchetypeStageLinkedProp.ts#AutoMovieArchetypeStageLinkedProp.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createStageWeaponPropArchetype` declares the linked stage-weapon-prop family's dimensions, parts, connections, joints, fragments, sites, materials and mass properties over the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeStageLinkedProp.create` path through `createStageWeaponPropArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeStageLinkedProp.create` builds the weapon prop with its hinged ornament end; `AutoMovieArchetypeStageProps.test.ts`'s "a linked prop hinges its ornament end and refuses a turn beyond its hinge" checks the link hinge, the swung end's moved translation and a 181-degree refusal, while `archetypeFamilies.test.ts` checks default, band extrema and refusals.

# src/models/props/equipment/AutoMovieArchetypeStageMaceProp.ts#AutoMovieArchetypeStageMaceProp.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createStageWeaponPropArchetype` declares the mace stage-weapon-prop family's dimensions, parts, connections, sites, materials and mass properties over the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeStageMaceProp.create` path through `createStageWeaponPropArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeStageMaceProp.create` builds the mace with its grip, point and strike contacts; `AutoMovieArchetypeStageProps.test.ts`'s "a mace carries the grip, point and strike contacts" checks the grounded height, handle grip, point at the top, strike at the ornament's forward extreme above the grip and zero-height refusal, while `archetypeFamilies.test.ts` checks default, band extrema and refusals.

# src/models/props/equipment/AutoMovieArchetypeStagePoleBladeProp.ts#AutoMovieArchetypeStagePoleBladeProp.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Helper `createStageWeaponPropArchetype` declares the shaft, blade, contacts, materials and mass. `declareStagePoleBladeHead` supplies the blade as an XY outline with an extrusion depth of `2 * 0.012 * height`. The side-blade profile adds its own extruded outline.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Each station gives the two edge positions at one height. The outline follows the right edge upwards and the left edge downwards. The compiler builds the solid from this boundary and its stated thickness.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeStagePoleBladeProp.create` builds long-blade, crescent-blade, side-blade and serpent-blade pole props with their shaft marks; `AutoMovieArchetypeStageProps.test.ts`'s "a pole blade exposes its shaft marks and adds the side edge only on the side-blade profile" checks each kind's height, grip, shaft, tip, edge and rear contacts and side-edge presence only on the side blade, while `archetypeFamilies.test.ts` checks default, band extrema and refusals.

# src/models/props/equipment/AutoMovieArchetypeStagePracticeSwordProp.ts#AutoMovieArchetypeStagePracticeSwordProp.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createStageBladePropArchetype` declares the practice-sword stage-prop family's dimensions, parts, connections, sites, materials and mass properties over the model compiler; own-dimension formulas remain declarations.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeStagePracticeSwordProp.create` path through `createStageBladePropArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeStagePracticeSwordProp.create` builds the edged practice sword; `AutoMovieArchetypeStageProps.test.ts`'s "the practice sword carries its edge while the two-handed sword carries none" checks its edge contact, length extent and shared model laws, while `archetypeFamilies.test.ts` checks default, band extrema and refusals.

# src/models/props/equipment/AutoMovieArchetypeStagePrimingWire.ts#AutoMovieArchetypeStagePrimingWire.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createStagePrimingWireArchetype` declares the priming-wire family's dimensions, parts, connections, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeStagePrimingWire.create` path through `createStagePrimingWireArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeStagePrimingWire.create` builds the priming wire's ring, stem, face and grip; `stageToolCases.ts`'s "stage-priming-wire" checks the grounded ring, ring diameter, stem top and thickness, face at the tip and grip aperture matching the wire, while `archetypeFamilies.test.ts` checks default, band extrema and refusals. `AutoMovieArchetypeStagePrimingWire.test.ts` checks that the wire weighs the 1862 Ordnance Manual's 0.08 lb garrison wire scaled by the length of wire in the field wire's ring and 8 in stem, that the 8 in stem runs from the ring's top, that ring and stem are steel of the 0.175 in wire, and that the precision grip pinches the ring at its middle from the side while the face points along the stem out of its 10 in point.

# src/models/props/equipment/AutoMovieArchetypeStageShaftProp.ts#AutoMovieArchetypeStageShaftProp.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createStageWeaponPropArchetype` declares the shaft stage-weapon-prop family's dimensions, parts, connections, joints, fragments, sites, materials and mass properties over the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeStageShaftProp.create` path through `createStageWeaponPropArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeStageShaftProp.create` builds pike, shuo and halberd shafts with their grip and ornament; `AutoMovieArchetypeStageProps.test.ts`'s "a shaft profile stands to its height with a mid-shaft grip" checks each kind's grounded stated height, handle grip inside the shaft with its hand-approach axes, shared model laws and zero-height refusal, while `archetypeFamilies.test.ts` checks default, band extrema and refusals.

# src/models/props/equipment/AutoMovieArchetypeStageSling.ts#AutoMovieArchetypeStageSling.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createStageSlingArchetype` declares the stage-sling family's dimensions, parts, connections, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeStageSling.create` path through `createStageSlingArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeStageSling.create` builds the sling from its length, pouch width and mass; `stageToolCases.ts`'s "stage-sling" checks the 1.78 m length, 4 cm pouch width and stated mass, while `archetypeFamilies.test.ts` checks default, band extrema and refusals. `AutoMovieArchetypeStageSling.test.ts` checks for seeds 0 to 2 that each drawn sling weighs its `mass` under the given scene id.

# src/models/props/equipment/AutoMovieArchetypeStageSpongeRammer.ts#AutoMovieArchetypeStageSpongeRammer.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createStageSpongeRammerArchetype` declares the sponge-rammer family's dimensions, parts, connections, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeStageSpongeRammer.create` path through `createStageSpongeRammerArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeStageSpongeRammer.create` builds the sponge rammer as its drill-book staff and sponge; `stageToolCases.ts`'s "stage-sponge-rammer" checks its 77 in length, 4.5 lb mass and 1.5 in staff, while `archetypeFamilies.test.ts` checks default, band extrema and refusals. `AutoMovieArchetypeStageSpongeRammer.test.ts` checks that every part weighs a positive share, that the shares sum to the whole, and that the scene id is kept.

# src/models/props/equipment/AutoMovieArchetypeStageTrailHandspike.ts#AutoMovieArchetypeStageTrailHandspike.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createStageTrailHandspikeArchetype` declares the trail-handspike family's dimensions, parts, connections, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeStageTrailHandspike.create` path through `createStageTrailHandspikeArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeStageTrailHandspike.create` builds the trail handspike from its length and mass; `stageToolCases.ts`'s "stage-trail-handspike" checks its 53 in length and 7.25 lb mass, while `archetypeFamilies.test.ts` checks default, band extrema and refusals. `AutoMovieArchetypeStageTrailHandspike.test.ts` checks that every part weighs a positive share, that the shares sum to the whole, and that the scene id is kept.

# src/models/props/equipment/AutoMovieArchetypeStageTwoHandedSwordProp.ts#AutoMovieArchetypeStageTwoHandedSwordProp.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createStageBladePropArchetype` declares the two-handed-sword stage-prop family's dimensions, parts, connections, sites, materials and mass properties over the model compiler; own-dimension formulas remain declarations.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeStageTwoHandedSwordProp.create` path through `createStageBladePropArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeStageTwoHandedSwordProp.create` builds the unedged two-handed sword; `AutoMovieArchetypeStageProps.test.ts`'s "the practice sword carries its edge while the two-handed sword carries none" checks its length extent, absent edge contact, shared model laws and zero-length refusal, while `archetypeFamilies.test.ts` checks default, band extrema and refusals.

# src/models/props/equipment/AutoMovieArchetypeStageWeaponProp.ts#AutoMovieArchetypeStageWeaponProp.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createStageWeaponPropArchetype` declares the stage-weapon-prop family's dimensions, parts, connections, joints, fragments, sites, materials and mass properties over the model compiler; own-dimension formulas remain declarations.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeStageWeaponProp.create` path through `createStageWeaponPropArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeStageWeaponProp.create` dispatches the mace, pike, shuo, halberd, long-blade, offset-hammer and linked outlines; `AutoMovieArchetypeStageProps.test.ts`'s "the weapon prop factory builds each outline at its height with its own contacts" checks each kind's grounded stated height, handle grip inside the round shaft with its hand approach, mace ornament roundness, pike under shuo under mace width, halberd side ornament, mace point and strike contacts at the ornament extremes and zero-height refusal, while `archetypeFamilies.test.ts` checks default, band extrema and refusals.

# src/models/props/equipment/AutoMovieArchetypeStageWorm.ts#AutoMovieArchetypeStageWorm.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createStageWormArchetype` declares the stage-worm family's dimensions, parts, connections, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeStageWorm.create` path through `createStageWormArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeStageWorm.create` builds the worm as its drill-book staff; `stageToolCases.ts`'s "stage-worm" checks its 72 in length, 3.6 lb mass and 1.5 in staff, while `archetypeFamilies.test.ts` checks default, band extrema and refusals. `AutoMovieArchetypeStageWorm.test.ts` checks that every part weighs a positive share, that the shares sum to the whole, and that the scene id is kept.
