# src/models/weapons/AutoMovieArchetypeArmour.ts#AutoMovieArchetypeArmour.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function delegates to `createWornArmour`, which draws the selected armour's bands and models and chooses a shell declaration (`declareHelmet`, `declareBrimmedHelmet`, `declareTorsoArmour`, `declareGauntlet` or `declareLimbGuard`). The declarations state only dimensions, parts, connections, sites, physics and own-dimension formulas; the genuine model-compiler services `draw`, `derive`, `rectangularTube` and `compile` compute the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No helper on the call path is an old calculation moved into a compiler or internal folder or hidden behind a helper: the shell helpers only assemble declarations and formulas, and every computing path is a genuine model-compiler service.

# src/models/weapons/AutoMovieArchetypeArmour.ts#AutoMovieArchetypeArmour.bone

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function delegates to the `boneArmourArchetype` switch, which names the humanoid bone each armour kind covers; it declares no geometry and needs no model-compiler call.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The helper is a fixed name lookup over kind and side; it holds no calculation, solver, placement or hidden compiler path.

# src/models/weapons/AutoMovieArchetypeBow.ts#AutoMovieArchetypeBow.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function delegates to its private producer, which declares only family data such as dimensions, parts, connections, joints, repeats, lines, sites, physics and own-dimension formulas; the model compiler draws the bands and choices, computes shapes, placement, mass, contacts and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No helper on the call path is an old calculation moved into a compiler or internal folder or hidden behind a helper: the path holds only declaration, dispatch and data helpers together with the genuine model-compiler services `draw`, `derive` and `compile`.

# src/models/weapons/AutoMovieArchetypeCannon.ts#AutoMovieArchetypeCannon.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function delegates to its private producer, which declares only family data such as dimensions, parts, connections, joints, repeats, lines, sites, physics and own-dimension formulas; the model compiler draws the bands and choices, computes shapes, placement, mass, contacts and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No helper on the call path is an old calculation moved into a compiler or internal folder or hidden behind a helper: the path holds only declaration, dispatch and data helpers together with the genuine model-compiler services `draw`, `derive` and `compile`.

# src/models/weapons/AutoMovieArchetypeClub.ts#AutoMovieArchetypeClub.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function delegates to its private producer, which declares only family data such as dimensions, parts, connections, joints, repeats, lines, sites, physics and own-dimension formulas; the model compiler draws the bands and choices, computes shapes, placement, mass, contacts and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No helper on the call path is an old calculation moved into a compiler or internal folder or hidden behind a helper: the path holds only declaration, dispatch and data helpers together with the genuine model-compiler services `draw`, `derive` and `compile`.

# src/models/weapons/AutoMovieArchetypeCostumeCuirass.ts#AutoMovieArchetypeCostumeCuirass.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function delegates to its private producer, which selects the cuirass shell declaration through the shared armour producer; the declaration states only dimensions, parts, connections, sites, physics and own-dimension formulas, and the model compiler computes shapes, placement, mass, contacts and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No helper on the call path is an old calculation moved into a compiler or internal folder or hidden behind a helper: the shell helper only assembles its declaration and formulas, and every computing path is a genuine model-compiler service.

# src/models/weapons/AutoMovieArchetypeCostumeGauntlet.ts#AutoMovieArchetypeCostumeGauntlet.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function delegates to its private producer, which selects the gauntlet shell declaration through the shared armour producer; the declaration states only dimensions, parts, connections, sites, physics and own-dimension formulas, and the model compiler computes shapes, placement, mass, contacts and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No helper on the call path is an old calculation moved into a compiler or internal folder or hidden behind a helper: the shell helper only assembles its declaration and formulas, and every computing path is a genuine model-compiler service.

# src/models/weapons/AutoMovieArchetypeCostumeGreave.ts#AutoMovieArchetypeCostumeGreave.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function delegates to its private producer, which selects the greave shell declaration through the shared armour producer; the declaration states only dimensions, parts, connections, sites, physics and own-dimension formulas, and the model compiler computes shapes, placement, mass, contacts and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No helper on the call path is an old calculation moved into a compiler or internal folder or hidden behind a helper: the shell helper only assembles its declaration and formulas, and every computing path is a genuine model-compiler service.

# src/models/weapons/AutoMovieArchetypeCostumeHelmet.ts#AutoMovieArchetypeCostumeHelmet.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function delegates to its private producer, which selects the helmet shell declaration through the shared armour producer; the declaration states only dimensions, parts, connections, sites, physics and own-dimension formulas, and the model compiler computes shapes, placement, mass, contacts and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No helper on the call path is an old calculation moved into a compiler or internal folder or hidden behind a helper: the shell helper only assembles its declaration and formulas, and every computing path is a genuine model-compiler service.

# src/models/weapons/AutoMovieArchetypeCostumeMail.ts#AutoMovieArchetypeCostumeMail.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function delegates to its private producer, which selects the mail shell declaration through the shared armour producer; the declaration states only dimensions, parts, connections, sites, physics and own-dimension formulas, including the mail wall formula from its mass and cover, and the model compiler computes shapes, placement, mass, contacts and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No helper on the call path is an old calculation moved into a compiler or internal folder or hidden behind a helper: the shell helper only assembles its declaration and own-dimension formulas, and every computing path is a genuine model-compiler service.

# src/models/weapons/AutoMovieArchetypeCostumeVambrace.ts#AutoMovieArchetypeCostumeVambrace.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function delegates to its private producer, which selects the vambrace shell declaration through the shared armour producer; the declaration states only dimensions, parts, connections, sites, physics and own-dimension formulas, and the model compiler computes shapes, placement, mass, contacts and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No helper on the call path is an old calculation moved into a compiler or internal folder or hidden behind a helper: the shell helper only assembles its declaration and formulas, and every computing path is a genuine model-compiler service.

# src/models/weapons/AutoMovieArchetypeHandgun.ts#AutoMovieArchetypeHandgun.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function delegates to `createHandgunArchetype`, which draws the frame/model figures and selects the pistol, revolver or flintlock-pistol declaration; the declarations state only dimensions, parts, connections, joints, sites, physics and own-dimension formulas, and the model compiler computes shapes, placement, mass, contacts and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No helper on the call path is an old calculation moved into a compiler or internal folder or hidden behind a helper: the path holds only declaration helpers, cited figure data and the genuine model-compiler services `draw`, `derive` and `compile`.

# src/models/weapons/AutoMovieArchetypeHolster.ts#AutoMovieArchetypeHolster.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function delegates to its private producer, which declares only family data such as dimensions, parts, connections, joints, repeats, lines, sites, physics and own-dimension formulas; the model compiler draws the bands and choices, computes shapes, placement, mass, contacts and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No helper on the call path is an old calculation moved into a compiler or internal folder or hidden behind a helper: the path holds only declaration, dispatch and data helpers together with the genuine model-compiler services `draw`, `derive` and `compile`.

# src/models/weapons/AutoMovieArchetypeLongGun.ts#AutoMovieArchetypeLongGun.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function delegates to its private producer, which draws the lock/model figures and compiles the long-gun declaration of dimensions, parts, connections, joints, sites, physics and own-dimension formulas; the model compiler computes shapes, placement, mass, contacts and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No helper on the call path is an old calculation moved into a compiler or internal folder or hidden behind a helper: the path holds only declaration, dispatch and data helpers together with the genuine model-compiler services `draw`, `derive` and `compile`.

# src/models/weapons/AutoMovieArchetypeMagazine.ts#AutoMovieArchetypeMagazine.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function delegates to its private producer, which declares only family data such as dimensions, parts, connections, joints, repeats, lines, sites, physics and own-dimension formulas; the model compiler draws the bands and choices, computes shapes, placement, mass, contacts and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No helper on the call path is an old calculation moved into a compiler or internal folder or hidden behind a helper: the path holds only declaration, dispatch and data helpers together with the genuine model-compiler services `draw`, `derive` and `compile`.

# src/models/weapons/AutoMovieArchetypePell.ts#AutoMovieArchetypePell.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function delegates to its private producer, which declares only family data such as dimensions, parts, connections, joints, repeats, lines, sites, physics and own-dimension formulas; the model compiler draws the bands and choices, computes shapes, placement, mass, contacts and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No helper on the call path is an old calculation moved into a compiler or internal folder or hidden behind a helper: the path holds only declaration, dispatch and data helpers together with the genuine model-compiler services `draw`, `derive` and `compile`.

# src/models/weapons/AutoMovieArchetypePolearm.ts#AutoMovieArchetypePolearm.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function delegates to its private producer, which declares only family data such as dimensions, parts, connections, joints, repeats, lines, sites, physics and own-dimension formulas; the model compiler draws the bands and choices, computes shapes, placement, mass, contacts and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No helper on the call path is an old calculation moved into a compiler or internal folder or hidden behind a helper: the path holds only declaration, dispatch and data helpers together with the genuine model-compiler services `draw`, `derive` and `compile`.

# src/models/weapons/AutoMovieArchetypePracticeBaton.ts#AutoMovieArchetypePracticeBaton.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function delegates to its private producer, which declares only family data such as dimensions, parts, connections, joints, repeats, lines, sites, physics and own-dimension formulas; the model compiler draws the bands and choices, computes shapes, placement, mass, contacts and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No helper on the call path is an old calculation moved into a compiler or internal folder or hidden behind a helper: the path holds only declaration, dispatch and data helpers together with the genuine model-compiler services `draw`, `derive` and `compile`.

# src/models/weapons/AutoMovieArchetypeProjectile.ts#AutoMovieArchetypeProjectile.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function delegates to `createProjectileArchetype`, which draws the projectile kind's bands and figures and compiles the matching declaration of dimensions, parts, connections, sites, physics and own-dimension formulas; the model compiler computes shapes, placement, mass, contacts and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No helper on the call path is an old calculation moved into a compiler or internal folder or hidden behind a helper: the path holds declaration helpers, the cited flight-data helper for drag area and restitution, and the genuine model-compiler services `draw`, `derive` and `compile`.

# src/models/weapons/AutoMovieArchetypeProjectile.ts#AutoMovieArchetypeProjectile.flight

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function delegates to `projectileFlight`, which reads the cited `PROJECTILE_FLIGHT` table and returns the drag coefficient and circular reference area from the given radius, or the soil restitution for kinds that read it; it declares no model and calls no compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The helper is a direct flight-data selector and circle-area formula on the given radius, not an old calculation moved into a compiler or hidden behind a solver; it holds no placement, fit, mass or check.

# src/models/weapons/AutoMovieArchetypeShield.ts#AutoMovieArchetypeShield.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function delegates to its private producer, which declares only family data such as dimensions, parts, connections, joints, repeats, lines, sites, physics and own-dimension formulas; the model compiler draws the bands and choices, computes shapes, placement, mass, contacts and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No helper on the call path is an old calculation moved into a compiler or internal folder or hidden behind a helper: the path holds only declaration, dispatch and data helpers together with the genuine model-compiler services `draw`, `derive` and `compile`.

# src/models/weapons/AutoMovieArchetypeSiegeEngine.ts#AutoMovieArchetypeSiegeEngine.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function delegates to its private producer, which declares only family data such as dimensions, parts, connections, joints, repeats, lines, sites, physics and own-dimension formulas; the model compiler draws the bands and choices, computes shapes, placement, mass, contacts and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No helper on the call path is an old calculation moved into a compiler or internal folder or hidden behind a helper: the path holds only declaration, dispatch and data helpers together with the genuine model-compiler services `draw`, `derive` and `compile`.

# src/models/weapons/AutoMovieArchetypeStageBallProp.ts#AutoMovieArchetypeStageBallProp.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function delegates to its private producer, which declares only family data such as dimensions, parts, connections, joints, repeats, lines, sites, physics and own-dimension formulas; the model compiler draws the bands and choices, computes shapes, placement, mass, contacts and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No helper on the call path is an old calculation moved into a compiler or internal folder or hidden behind a helper: the path holds only declaration, dispatch and data helpers together with the genuine model-compiler services `draw`, `derive` and `compile`.

# src/models/weapons/AutoMovieArchetypeStageBayonet.ts#AutoMovieArchetypeStageBayonet.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function delegates to its private producer, which declares only family data such as dimensions, parts, connections, joints, repeats, lines, sites, physics and own-dimension formulas; the model compiler draws the bands and choices, computes shapes, placement, mass, contacts and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No helper on the call path is an old calculation moved into a compiler or internal folder or hidden behind a helper: the path holds only declaration, dispatch and data helpers together with the genuine model-compiler services `draw`, `derive` and `compile`.

# src/models/weapons/AutoMovieArchetypeStageBladeCarrier.ts#AutoMovieArchetypeStageBladeCarrier.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function delegates to its private producer, which declares only family data such as dimensions, parts, connections, joints, repeats, lines, sites, physics and own-dimension formulas; the model compiler draws the bands and choices, computes shapes, placement, mass, contacts and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No helper on the call path is an old calculation moved into a compiler or internal folder or hidden behind a helper: the path holds only declaration, dispatch and data helpers together with the genuine model-compiler services `draw`, `derive` and `compile`.

# src/models/weapons/AutoMovieArchetypeStageCartridgeProp.ts#AutoMovieArchetypeStageCartridgeProp.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function delegates to its private producer, which declares only family data such as dimensions, parts, connections, joints, repeats, lines, sites, physics and own-dimension formulas; the model compiler draws the bands and choices, computes shapes, placement, mass, contacts and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No helper on the call path is an old calculation moved into a compiler or internal folder or hidden behind a helper: the path holds only declaration, dispatch and data helpers together with the genuine model-compiler services `draw`, `derive` and `compile`.

# src/models/weapons/AutoMovieArchetypeStageCasing.ts#AutoMovieArchetypeStageCasing.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function delegates to its private producer, which declares only family data such as dimensions, parts, connections, joints, repeats, lines, sites, physics and own-dimension formulas; the model compiler draws the bands and choices, computes shapes, placement, mass, contacts and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No helper on the call path is an old calculation moved into a compiler or internal folder or hidden behind a helper: the path holds only declaration, dispatch and data helpers together with the genuine model-compiler services `draw`, `derive` and `compile`.

# src/models/weapons/AutoMovieArchetypeStageGrenadeProp.ts#AutoMovieArchetypeStageGrenadeProp.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function delegates to its private producer, which declares only family data such as dimensions, parts, connections, joints, repeats, lines, sites, physics and own-dimension formulas; the model compiler draws the bands and choices, computes shapes, placement, mass, contacts and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No helper on the call path is an old calculation moved into a compiler or internal folder or hidden behind a helper: the path holds only declaration, dispatch and data helpers together with the genuine model-compiler services `draw`, `derive` and `compile`.

# src/models/weapons/AutoMovieArchetypeStageHandBowProp.ts#AutoMovieArchetypeStageHandBowProp.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function delegates to its private producer, which declares only family data such as dimensions, parts, connections, joints, repeats, lines, sites, physics and own-dimension formulas; the model compiler draws the bands and choices, computes shapes, placement, mass, contacts and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No helper on the call path is an old calculation moved into a compiler or internal folder or hidden behind a helper: the path holds only declaration, dispatch and data helpers together with the genuine model-compiler services `draw`, `derive` and `compile`.

# src/models/weapons/AutoMovieArchetypeStageHolster.ts#AutoMovieArchetypeStageHolster.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function delegates to its private producer, which declares only family data such as dimensions, parts, connections, joints, repeats, lines, sites, physics and own-dimension formulas; the model compiler draws the bands and choices, computes shapes, placement, mass, contacts and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No helper on the call path is an old calculation moved into a compiler or internal folder or hidden behind a helper: the path holds only declaration, dispatch and data helpers together with the genuine model-compiler services `draw`, `derive` and `compile`.

# src/models/weapons/AutoMovieArchetypeStageMatchlock.ts#AutoMovieArchetypeStageMatchlock.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function delegates to its private producer, which declares only family data such as dimensions, parts, connections, joints, repeats, lines, sites, physics and own-dimension formulas; the model compiler draws the bands and choices, computes shapes, placement, mass, contacts and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No helper on the call path is an old calculation moved into a compiler or internal folder or hidden behind a helper: the path holds only declaration, dispatch and data helpers together with the genuine model-compiler services `draw`, `derive` and `compile`.

# src/models/weapons/AutoMovieArchetypeStagePercussionRifle.ts#AutoMovieArchetypeStagePercussionRifle.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function delegates to its private producer, which declares only family data such as dimensions, parts, connections, joints, repeats, lines, sites, physics and own-dimension formulas; the model compiler draws the bands and choices, computes shapes, placement, mass, contacts and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No helper on the call path is an old calculation moved into a compiler or internal folder or hidden behind a helper: the path holds only declaration, dispatch and data helpers together with the genuine model-compiler services `draw`, `derive` and `compile`.

# src/models/weapons/AutoMovieArchetypeStagePouch.ts#AutoMovieArchetypeStagePouch.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function delegates to its private producer, which declares only family data such as dimensions, parts, connections, joints, repeats, lines, sites, physics and own-dimension formulas; the model compiler draws the bands and choices, computes shapes, placement, mass, contacts and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No helper on the call path is an old calculation moved into a compiler or internal folder or hidden behind a helper: the path holds only declaration, dispatch and data helpers together with the genuine model-compiler services `draw`, `derive` and `compile`.

# src/models/weapons/AutoMovieArchetypeStageQuiver.ts#AutoMovieArchetypeStageQuiver.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function delegates to its private producer, which declares only family data such as dimensions, parts, connections, joints, repeats, lines, sites, physics and own-dimension formulas; the model compiler draws the bands and choices, computes shapes, placement, mass, contacts and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No helper on the call path is an old calculation moved into a compiler or internal folder or hidden behind a helper: the path holds only declaration, dispatch and data helpers together with the genuine model-compiler services `draw`, `derive` and `compile`.

# src/models/weapons/AutoMovieArchetypeStageRoundProp.ts#AutoMovieArchetypeStageRoundProp.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function delegates to its private producer, which declares only family data such as dimensions, parts, connections, joints, repeats, lines, sites, physics and own-dimension formulas; the model compiler draws the bands and choices, computes shapes, placement, mass, contacts and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No helper on the call path is an old calculation moved into a compiler or internal folder or hidden behind a helper: the path holds only declaration, dispatch and data helpers together with the genuine model-compiler services `draw`, `derive` and `compile`.

# src/models/weapons/AutoMovieArchetypeStageShaftToken.ts#AutoMovieArchetypeStageShaftToken.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function delegates to its private producer, which declares only family data such as dimensions, parts, connections, joints, repeats, lines, sites, physics and own-dimension formulas; the model compiler draws the bands and choices, computes shapes, placement, mass, contacts and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No helper on the call path is an old calculation moved into a compiler or internal folder or hidden behind a helper: the path holds only declaration, dispatch and data helpers together with the genuine model-compiler services `draw`, `derive` and `compile`.

# src/models/weapons/AutoMovieArchetypeStageStockBowProp.ts#AutoMovieArchetypeStageStockBowProp.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function delegates to its private producer, which declares only family data such as dimensions, parts, connections, joints, repeats, lines, sites, physics and own-dimension formulas; the model compiler draws the bands and choices, computes shapes, placement, mass, contacts and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No helper on the call path is an old calculation moved into a compiler or internal folder or hidden behind a helper: the path holds only declaration, dispatch and data helpers together with the genuine model-compiler services `draw`, `derive` and `compile`.

# src/models/weapons/AutoMovieArchetypeStageStoneProp.ts#AutoMovieArchetypeStageStoneProp.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function delegates to its private producer, which declares only family data such as dimensions, parts, connections, joints, repeats, lines, sites, physics and own-dimension formulas; the model compiler draws the bands and choices, computes shapes, placement, mass, contacts and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No helper on the call path is an old calculation moved into a compiler or internal folder or hidden behind a helper: the path holds only declaration, dispatch and data helpers together with the genuine model-compiler services `draw`, `derive` and `compile`.

# src/models/weapons/AutoMovieArchetypeSword.ts#AutoMovieArchetypeSword.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function delegates to its private producer, which declares only family data such as dimensions, parts, connections, joints, repeats, lines, sites, physics and own-dimension formulas; the model compiler draws the bands and choices, computes shapes, placement, mass, contacts and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No helper on the call path is an old calculation moved into a compiler or internal folder or hidden behind a helper: the path holds only declaration, dispatch and data helpers together with the genuine model-compiler services `draw`, `derive` and `compile`.

# src/models/weapons/AutoMovieArchetypeWeaponLoop.ts#AutoMovieArchetypeWeaponLoop.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function delegates to its private producer, which declares only family data such as dimensions, parts, connections, joints, repeats, lines, sites, physics and own-dimension formulas; the model compiler draws the bands and choices, computes shapes, placement, mass, contacts and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No helper on the call path is an old calculation moved into a compiler or internal folder or hidden behind a helper: the path holds only declaration, dispatch and data helpers together with the genuine model-compiler services `draw`, `derive` and `compile`.

# src/models/weapons/AutoMovieArchetypeWeaponRack.ts#AutoMovieArchetypeWeaponRack.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function delegates to its private producer, which declares only family data such as dimensions, parts, connections, joints, repeats, lines, sites, physics and own-dimension formulas; the model compiler draws the bands and choices, computes shapes, placement, mass, contacts and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No helper on the call path is an old calculation moved into a compiler or internal folder or hidden behind a helper: the path holds only declaration, dispatch and data helpers together with the genuine model-compiler services `draw`, `derive` and `compile`.

# src/models/siege/AutoMovieArchetypeTrebuchet.ts#AutoMovieArchetypeTrebuchet.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function delegates to its private producer, which declares only family data such as dimensions, parts, connections, joints, repeats, lines, sites, physics and own-dimension formulas; the model compiler draws the bands and choices, computes shapes, placement, mass, contacts and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No helper on the call path is an old calculation moved into a compiler or internal folder or hidden behind a helper: the path holds only declaration, dispatch and data helpers together with the genuine model-compiler services `draw`, `derive` and `compile`.

# src/models/archery/AutoMovieArchetypeArrow.ts#AutoMovieArchetypeArrow.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function delegates to `createArrowArchetype`, which draws the arrow's read figures and compiles the declaration of dimensions, parts, connections, sites, physics and own-dimension formulas; the model compiler computes shapes, placement, mass, contacts and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No helper on the call path is an old calculation moved into a compiler or internal folder or hidden behind a helper: the path holds declaration helpers, the cited flight-data helper for drag area and restitution, and the genuine model-compiler services `draw`, `derive` and `compile`.

# src/models/weapons/AutoMovieArchetypeClub.ts#AutoMovieArchetypeClub.IProducers.bat

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

This type-only `IProducers` member declares the callable signature of the named bat producer; the runtime binding returns that public factory, which declares and compiles its model through the shared bases.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The declaration is an interface signature with no body, and its runtime binding is the named public factory; no helper or old calculation is hidden in it.

# src/models/weapons/AutoMovieArchetypeClub.ts#AutoMovieArchetypeClub.IProducers.baton

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

This type-only `IProducers` member declares the callable signature of the named baton producer; the runtime binding returns that public factory, which declares and compiles its model through the shared bases.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The declaration is an interface signature with no body, and its runtime binding is the named public factory; no helper or old calculation is hidden in it.
