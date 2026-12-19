# src/models/weapons/AutoMovieArchetypeArmour.ts#AutoMovieArchetypeArmour.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeArmour.create` returns `createWornArmour<Dimension>(ARMOUR_KINDS, params, seed)`, whose shell declarations for helmets, brimmed helmets, torsos, gauntlets and limb guards pass only dimensions, parts, connections, sites, physics and own formulas to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeArmour.create` route through `createWornArmour<Dimension>` reaches the shell declaration helpers and the genuine model-compiler services `draw`, `derive`, `rectangularTube` and `compile`; no moved armour calculation is hidden there.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeArmour.create` builds the family's declared model through the public model compiler and returns independent findings for out-of-contract inputs; `personalCases.ts` case "personal-armour-cuirass" checks its feature promises; `archetypeFamilies.test.ts` checks its default builds, band extrema and out-of-band refusals; the common case checker verifies each built model's closed surfaces, mass, joint limits and sites.

# src/models/weapons/AutoMovieArchetypeArmour.ts#AutoMovieArchetypeArmour.bone

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeArmour.bone` returns `boneArmourArchetype(kind, side)`, a switch over armour kinds that names the covered head, chest, hand, lower-arm or lower-leg bone and declares no geometry.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeArmour.bone` body is the fixed `boneArmourArchetype` lookup on kind and side; it contains no calculation, compiler call or hidden helper path.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeArmour.bone` maps each armour kind to the humanoid bone it covers, defaulting an omitted limb side to the left; `AutoMovieArchetypeArmour.test.ts` checks head for every helmet kind, chest for cuirass and mail, and left and right hand, lower arm and lower leg for gauntlet, vambrace and greave.

# src/models/weapons/AutoMovieArchetypeBow.ts#AutoMovieArchetypeBow.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeBow.create` only returns `createBowArchetype(params, seed)`; the producer path declares the bow family's dimensions, parts, connections, joints, sites, physics and own formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeBow.create` reaches only `createBowArchetype` and its declaration/data helpers plus genuine model-compiler services; no renamed or moved calculation appears on that path.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeBow.create` builds the family's declared model through the public model compiler and returns independent findings for out-of-contract inputs; `carriedCases.ts` case "carried-bow-longbow" checks its feature promises; `archetypeFamilies.test.ts` checks its default builds, band extrema and out-of-band refusals; the common case checker verifies each built model's closed surfaces, mass, joint limits and sites.

# src/models/weapons/AutoMovieArchetypeCannon.ts#AutoMovieArchetypeCannon.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeCannon.create` forwards directly to `createCannonArchetype(params, seed)`; that producer declares the cannon family's dimensions, parts, connections, joints, sites, physics and own formulas for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeCannon.create` has no body work beyond `createCannonArchetype(params, seed)`; every helper on its producer route is declaration data or a genuine model-compiler service, never a hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeCannon.create` builds the family's declared model through the public model compiler and returns independent findings for out-of-contract inputs; `implementCases.ts` case "implement-cannon-field-gun" checks its feature promises; `archetypeFamilies.test.ts` checks its default builds, band extrema and out-of-band refusals; the common case checker verifies each built model's closed surfaces, mass, joint limits and sites.

# src/models/weapons/AutoMovieArchetypeClub.ts#AutoMovieArchetypeClub.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeClub.create` delegates to `createClubArchetype(params, seed)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeClub.create`, the path through `createClubArchetype(params, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeClub.create` builds the family's declared model through the public model compiler and returns independent findings for out-of-contract inputs; `strikingCases.ts` case "weapon-club-bat" checks its feature promises; `archetypeFamilies.test.ts` checks its default builds, band extrema and out-of-band refusals; the common case checker verifies each built model's closed surfaces, mass, joint limits and sites.

# src/models/weapons/AutoMovieArchetypeCostumeCuirass.ts#AutoMovieArchetypeCostumeCuirass.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeCostumeCuirass.create` evaluates `createCostumeCuirassArchetype(params, seed)`; its producer selects the cuirass armour producer and supplies the family declaration for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeCostumeCuirass.create`, the `createCostumeCuirassArchetype(params, seed)` delegation leads only to the shared armour producer, declaration data and genuine model-compiler services; no helper hides an old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeCostumeCuirass.create` builds the family's declared model through the public model compiler and returns independent findings for out-of-contract inputs; `personalCases.ts` case "personal-costume-cuirass" checks its feature promises; `archetypeFamilies.test.ts` checks the `AutoMovieArchetypeArmour` family entries' default builds, band extrema and out-of-band refusals; the common case checker verifies each built model's closed surfaces, mass, joint limits and sites.

# src/models/weapons/AutoMovieArchetypeCostumeGauntlet.ts#AutoMovieArchetypeCostumeGauntlet.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeCostumeGauntlet.create` only returns `createCostumeGauntletArchetype(params, seed)`; the producer selects the gauntlet armour declaration and the model compiler computes geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeCostumeGauntlet.create` reaches only `createCostumeGauntletArchetype`, the shared armour producer and declaration helpers plus genuine model-compiler services; no moved calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeCostumeGauntlet.create` builds the family's declared model through the public model compiler and returns independent findings for out-of-contract inputs; `personalCases.ts` case "personal-costume-gauntlet" checks its feature promises; `archetypeFamilies.test.ts` checks the `AutoMovieArchetypeArmour` family entries' default builds, band extrema and out-of-band refusals; the common case checker verifies each built model's closed surfaces, mass, joint limits and sites.

# src/models/weapons/AutoMovieArchetypeCostumeGreave.ts#AutoMovieArchetypeCostumeGreave.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeCostumeGreave.create` forwards directly to `createCostumeGreaveArchetype(params, seed)`; that producer selects the greave armour declaration and lets the model compiler compute the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeCostumeGreave.create` has no body work beyond `createCostumeGreaveArchetype(params, seed)`; the shared armour declaration and producer path reach only genuine model-compiler services and data, with no hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeCostumeGreave.create` builds the family's declared model through the public model compiler and returns independent findings for out-of-contract inputs; `personalCases.ts` case "personal-costume-greave" checks its feature promises; `archetypeFamilies.test.ts` checks the `AutoMovieArchetypeArmour` family entries' default builds, band extrema and out-of-band refusals; the common case checker verifies each built model's closed surfaces, mass, joint limits and sites.

# src/models/weapons/AutoMovieArchetypeCostumeHelmet.ts#AutoMovieArchetypeCostumeHelmet.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeCostumeHelmet.create` delegates to `createCostumeHelmetArchetype(params, seed)`, whose producer selects the helmet armour declaration and leaves computed geometry, mass and contacts to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeCostumeHelmet.create`, the path through `createCostumeHelmetArchetype(params, seed)` contains the shared armour producer, declaration builders and model-compiler services only; it holds no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeCostumeHelmet.create` builds the family's declared model through the public model compiler and returns independent findings for out-of-contract inputs; `personalCases.ts` case "personal-costume-helmet" checks its feature promises; `archetypeFamilies.test.ts` checks the `AutoMovieArchetypeArmour` family entries' default builds, band extrema and out-of-band refusals; the common case checker verifies each built model's closed surfaces, mass, joint limits and sites.

# src/models/weapons/AutoMovieArchetypeCostumeMail.ts#AutoMovieArchetypeCostumeMail.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeCostumeMail.create` evaluates `createCostumeMailArchetype(params, seed)`; its producer selects the mail-shirt declaration, whose own wall formula and armour data the model compiler resolves into the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeCostumeMail.create`, the `createCostumeMailArchetype(params, seed)` route reaches the shared armour declaration and genuine model-compiler services only; no moved calculation is hidden in its helpers.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeCostumeMail.create` builds the family's declared model through the public model compiler and returns independent findings for out-of-contract inputs; `personalCases.ts` case "personal-costume-mail" checks its feature promises; `archetypeFamilies.test.ts` checks the `AutoMovieArchetypeArmour` family entries' default builds, band extrema and out-of-band refusals; the common case checker verifies each built model's closed surfaces, mass, joint limits and sites.

# src/models/weapons/AutoMovieArchetypeCostumeVambrace.ts#AutoMovieArchetypeCostumeVambrace.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeCostumeVambrace.create` only returns `createCostumeVambraceArchetype(params, seed)`; the producer selects the vambrace armour declaration and the model compiler computes geometry, placement, contacts, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeCostumeVambrace.create` reaches only `createCostumeVambraceArchetype`, its shared armour declaration path and genuine model-compiler services; no moved or hidden calculation sits there.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeCostumeVambrace.create` builds the family's declared model through the public model compiler and returns independent findings for out-of-contract inputs; `personalCases.ts` case "personal-costume-vambrace" checks its feature promises; `archetypeFamilies.test.ts` checks the `AutoMovieArchetypeArmour` family entries' default builds, band extrema and out-of-band refusals; the common case checker verifies each built model's closed surfaces, mass, joint limits and sites.

# src/models/weapons/AutoMovieArchetypeHandgun.ts#AutoMovieArchetypeHandgun.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeHandgun.create` forwards directly to `createHandgunArchetype(params, seed)`; the producer selects the pistol, revolver or flintlock-pistol declaration and lets the model compiler compute the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeHandgun.create` has no body work beyond `createHandgunArchetype(params, seed)`; the frame/model draw, declarations and genuine model-compiler services on that route contain no hidden moved calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeHandgun.create` builds the family's declared model through the public model compiler and returns independent findings for out-of-contract inputs; `implementCases.ts` case "implement-handgun-fullsize" checks its feature promises; `archetypeFamilies.test.ts` checks its default builds, band extrema and out-of-band refusals; the common case checker verifies each built model's closed surfaces, mass, joint limits and sites.

# src/models/weapons/AutoMovieArchetypeHolster.ts#AutoMovieArchetypeHolster.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeHolster.create` delegates to `createHolsterArchetype(params, seed)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeHolster.create`, the path through `createHolsterArchetype(params, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeHolster.create` builds the family's declared model through the public model compiler and returns independent findings for out-of-contract inputs; `carriedCases.ts` case "carried-holster-low-ride" checks its feature promises; `archetypeFamilies.test.ts` checks its default builds, band extrema and out-of-band refusals; the common case checker verifies each built model's closed surfaces, mass, joint limits and sites.

# src/models/weapons/AutoMovieArchetypeLongGun.ts#AutoMovieArchetypeLongGun.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeLongGun.create` evaluates `createLongGunArchetype(params, seed)`; its producer draws the lock/model figures, compiles the long-gun declaration and returns geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeLongGun.create`, the `createLongGunArchetype(params, seed)` delegation leads only to long-gun declaration helpers, cited data and genuine model-compiler services; no helper renames or hides an old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeLongGun.create` builds the family's declared model through the public model compiler and returns independent findings for out-of-contract inputs; `implementCases.ts` case "implement-long-gun-carbine" checks its feature promises; `archetypeFamilies.test.ts` checks its default builds, band extrema and out-of-band refusals; the common case checker verifies each built model's closed surfaces, mass, joint limits and sites.

# src/models/weapons/AutoMovieArchetypeMagazine.ts#AutoMovieArchetypeMagazine.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeMagazine.create` only returns `createMagazineArchetype(params, seed)`; the producer path declares the magazine family's dimensions, parts, connections, sites, physics and own formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeMagazine.create` reaches only `createMagazineArchetype` and its declaration/data helpers plus genuine model-compiler services; no moved or hidden calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeMagazine.create` builds the family's declared model through the public model compiler and returns independent findings for out-of-contract inputs; `carriedCases.ts` case "carried-magazine-pistol" checks its feature promises; `archetypeFamilies.test.ts` checks its default builds, band extrema and out-of-band refusals; the common case checker verifies each built model's closed surfaces, mass, joint limits and sites.

# src/models/weapons/AutoMovieArchetypePell.ts#AutoMovieArchetypePell.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypePell.create` forwards directly to `createPellArchetype(params, seed)`; that producer declares the pell family's dimensions, parts, connections, sites, physics and own formulas for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypePell.create` has no body work beyond `createPellArchetype(params, seed)`; the producer path consists of declaration and cited data helpers plus genuine model-compiler services, with no hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypePell.create` builds the family's declared model through the public model compiler and returns independent findings for out-of-contract inputs; `strikingCases.ts` case "weapon-pell" checks its feature promises; `archetypeFamilies.test.ts` checks its default builds, band extrema and out-of-band refusals; the common case checker verifies each built model's closed surfaces, mass, joint limits and sites.

# src/models/weapons/AutoMovieArchetypePolearm.ts#AutoMovieArchetypePolearm.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypePolearm.create` delegates to `createPolearmArchetype(params, seed)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypePolearm.create`, the path through `createPolearmArchetype(params, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypePolearm.create` builds the family's declared model through the public model compiler and returns independent findings for out-of-contract inputs; `strikingCases.ts` case "weapon-polearm-spear" checks its feature promises; `archetypeFamilies.test.ts` checks its default builds, band extrema and out-of-band refusals; the common case checker verifies each built model's closed surfaces, mass, joint limits and sites.

# src/models/weapons/AutoMovieArchetypePracticeBaton.ts#AutoMovieArchetypePracticeBaton.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypePracticeBaton.create` evaluates `createPracticeBatonArchetype(params, seed)`; its producer supplies the practice-baton declaration and the model compiler computes geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypePracticeBaton.create`, the `createPracticeBatonArchetype(params, seed)` delegation leads only to family declaration data and genuine model-compiler services; no helper renames or hides an old family calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypePracticeBaton.create` builds the family's declared model through the public model compiler and returns independent findings for out-of-contract inputs; `strikingCases.ts` case "weapon-practice-baton" checks its feature promises; `archetypeFamilies.test.ts` checks the `AutoMovieArchetypeClub` family entries' default builds, band extrema and out-of-band refusals; the common case checker verifies each built model's closed surfaces, mass, joint limits and sites.

# src/models/weapons/AutoMovieArchetypeProjectile.ts#AutoMovieArchetypeProjectile.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeProjectile.create` only returns `createProjectileArchetype(params, seed)`; the producer dispatches the projectile or cartridge declaration, supplies its cited flight data, and lets the model compiler compute the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeProjectile.create` reaches only `createProjectileArchetype`, its declaration and cited flight-data helpers, and genuine model-compiler services; no renamed or moved calculation appears on that path.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeProjectile.create` builds the family's declared model through the public model compiler and returns independent findings for out-of-contract inputs; `carriedCases.ts` case "carried-projectile-ball" checks its feature promises; `archetypeFamilies.test.ts` checks its default builds, band extrema and out-of-band refusals; the common case checker verifies each built model's closed surfaces, mass, joint limits and sites.

# src/models/weapons/AutoMovieArchetypeProjectile.ts#AutoMovieArchetypeProjectile.flight

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeProjectile.flight` returns `projectileFlight(kind, radius)`, which reads cited `PROJECTILE_FLIGHT` values and returns drag coefficient, the circle reference area from the given radius, or soil restitution where the kind reads it; it declares no model.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeProjectile.flight` body calls only `projectileFlight` and the cited flight table; its direct circle-area formula is a declared radius-based figure, not a solver, check or moved internal calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeProjectile.flight` derives the drag and soil restitution of a launched projectile body from its kind and radius; `AutoMovieArchetypeProjectile.test.ts` checks the musket ball's 0.47 sphere drag over its cross-section without restitution, the arrow's 1.5 drag and absent bolt drag, and the 0.30 soil restitution and 0.47 drag of iron shot, grenade and stone.

# src/models/weapons/AutoMovieArchetypeShield.ts#AutoMovieArchetypeShield.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeShield.create` delegates to `createShieldArchetype(params, seed)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeShield.create`, the path through `createShieldArchetype(params, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeShield.create` builds the family's declared model through the public model compiler and returns independent findings for out-of-contract inputs; `carriedCases.ts` case "carried-shield-round" checks its feature promises; `archetypeFamilies.test.ts` checks its default builds, band extrema and out-of-band refusals; the common case checker verifies each built model's closed surfaces, mass, joint limits and sites.

# src/models/weapons/AutoMovieArchetypeSiegeEngine.ts#AutoMovieArchetypeSiegeEngine.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeSiegeEngine.create` evaluates `createSiegeEngineArchetype(params, seed)`; its producer supplies the siege-engine declaration and the model compiler computes geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeSiegeEngine.create`, the `createSiegeEngineArchetype(params, seed)` delegation leads only to family declaration data and genuine model-compiler services; no helper renames or hides an old family calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeSiegeEngine.create` builds the family's declared model through the public model compiler and returns independent findings for out-of-contract inputs; `implementCases.ts` case "implement-siege-engine-trebuchet" checks its feature promises; `archetypeFamilies.test.ts` checks its default builds, band extrema and out-of-band refusals; the common case checker verifies each built model's closed surfaces, mass, joint limits and sites.

# src/models/weapons/AutoMovieArchetypeStageBallProp.ts#AutoMovieArchetypeStageBallProp.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeStageBallProp.create` only returns `createProjectileArchetype({ ...params, kind: "ball" }, seed)`; the projectile producer selects the ball declaration, supplies its flight data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeStageBallProp.create` reaches only the projectile producer's ball declaration, cited flight-data helper and genuine model-compiler services; no moved calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeStageBallProp.create` builds the family's declared model through the public model compiler and returns independent findings for out-of-contract inputs; `pocketCases.ts` case "pocket-stage-ball" checks its feature promises; `archetypeFamilies.test.ts` checks the `AutoMovieArchetypeProjectile` family entries' default builds, band extrema and out-of-band refusals; the common case checker verifies each built model's closed surfaces, mass, joint limits and sites.

# src/models/weapons/AutoMovieArchetypeStageBayonet.ts#AutoMovieArchetypeStageBayonet.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeStageBayonet.create` forwards directly to `createStageBayonetArchetype(params)`; that producer declares the fixed stage-bayonet dimensions, parts, connections, sites and physics for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeStageBayonet.create` has no body work beyond `createStageBayonetArchetype(params)`; the producer path consists of declaration and cited data helpers plus genuine model-compiler services, with no hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeStageBayonet.create` builds the family's declared model through the public model compiler; `implementCases.ts` case "implement-stage-bayonet" checks its feature promises; the common case checker verifies each built model's closed surfaces, mass, joint limits and sites.

# src/models/weapons/AutoMovieArchetypeStageBladeCarrier.ts#AutoMovieArchetypeStageBladeCarrier.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeStageBladeCarrier.create` delegates to `createStageBladeCarrierArchetype(params, seed)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeStageBladeCarrier.create`, the path through `createStageBladeCarrierArchetype(params, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeStageBladeCarrier.create` builds the family's declared model through the public model compiler and returns independent findings for out-of-contract inputs; `carriedCases.ts` case "carried-stage-blade-carrier" checks its feature promises; `archetypeFamilies.test.ts` checks the `AutoMovieArchetypeHolster` family entries' default builds, band extrema and out-of-band refusals; the common case checker verifies each built model's closed surfaces, mass, joint limits and sites.

# src/models/weapons/AutoMovieArchetypeStageCartridgeProp.ts#AutoMovieArchetypeStageCartridgeProp.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeStageCartridgeProp.create` evaluates `createProjectileArchetype({ ...params, kind: "cartridge" }, seed)`; its projectile producer supplies the cartridge declaration and the model compiler computes geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeStageCartridgeProp.create`, the projectile producer route reaches only the cartridge declaration and genuine model-compiler services; no helper renames or hides an old family calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeStageCartridgeProp.create` builds the family's declared model through the public model compiler and returns independent findings for out-of-contract inputs; `pocketCases.ts` case "pocket-stage-cartridge" checks its feature promises; `archetypeFamilies.test.ts` checks the `AutoMovieArchetypeProjectile` family entries' default builds, band extrema and out-of-band refusals; the common case checker verifies each built model's closed surfaces, mass, joint limits and sites.

# src/models/weapons/AutoMovieArchetypeStageCasing.ts#AutoMovieArchetypeStageCasing.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeStageCasing.create` only returns `createStageCasingArchetype(params)`; the producer path declares the casing's dimensions, parts, connections, sites, physics and own formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeStageCasing.create` reaches only `createStageCasingArchetype` and its declaration/data helpers plus genuine model-compiler services; no moved or hidden calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeStageCasing.create` builds the family's declared model through the public model compiler; `pocketCases.ts` case "pocket-stage-casing" checks its feature promises; the common case checker verifies each built model's closed surfaces, mass, joint limits and sites.

# src/models/weapons/AutoMovieArchetypeStageGrenadeProp.ts#AutoMovieArchetypeStageGrenadeProp.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeStageGrenadeProp.create` forwards directly to `createProjectileArchetype({ ...params, kind: "grenade" }, seed)`; the projectile producer selects the grenade declaration and cited flight data and lets the model compiler compute the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeStageGrenadeProp.create` has no body work beyond its projectile producer call; that route reaches the grenade declaration, cited flight-data helper and genuine model-compiler services, with no hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeStageGrenadeProp.create` builds the family's declared model through the public model compiler and returns independent findings for out-of-contract inputs; `pocketCases.ts` case "pocket-stage-grenade" checks its feature promises; `archetypeFamilies.test.ts` checks the `AutoMovieArchetypeProjectile` family entries' default builds, band extrema and out-of-band refusals; the common case checker verifies each built model's closed surfaces, mass, joint limits and sites.

# src/models/weapons/AutoMovieArchetypeStageHandBowProp.ts#AutoMovieArchetypeStageHandBowProp.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeStageHandBowProp.create` delegates to `createBowArchetype(params, seed)`, leaving declaration data and own-dimension formulas to the bow producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeStageHandBowProp.create`, the path through `createBowArchetype(params, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeStageHandBowProp.create` builds the family's declared model through the public model compiler and returns independent findings for out-of-contract inputs; `carriedCases.ts` case "carried-stage-hand-bow" checks its feature promises; `archetypeFamilies.test.ts` checks the `AutoMovieArchetypeBow` family entries' default builds, band extrema and out-of-band refusals; the common case checker verifies each built model's closed surfaces, mass, joint limits and sites.

# src/models/weapons/AutoMovieArchetypeStageHolster.ts#AutoMovieArchetypeStageHolster.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeStageHolster.create` evaluates `createStageHolsterArchetype(params, seed)`; its producer supplies the holster declaration and the model compiler computes geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeStageHolster.create`, the `createStageHolsterArchetype(params, seed)` delegation leads only to family declaration data and genuine model-compiler services; no helper renames or hides an old family calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeStageHolster.create` builds the family's declared model through the public model compiler and returns independent findings for out-of-contract inputs; `carriedCases.ts` case "carried-stage-holster" checks its feature promises; `archetypeFamilies.test.ts` checks the `AutoMovieArchetypeHolster` family entries' default builds, band extrema and out-of-band refusals; the common case checker verifies each built model's closed surfaces, mass, joint limits and sites.

# src/models/weapons/AutoMovieArchetypeStageMatchlock.ts#AutoMovieArchetypeStageMatchlock.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeStageMatchlock.create` only returns `createStageMatchlockArchetype(params)`; the producer path declares the matchlock's dimensions, parts, connections, sites, physics and own formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeStageMatchlock.create` reaches only `createStageMatchlockArchetype` and its declaration/data helpers plus genuine model-compiler services; no moved or hidden calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeStageMatchlock.create` builds the family's declared model through the public model compiler; `implementCases.ts` case "implement-stage-matchlock" checks its feature promises; the common case checker verifies each built model's closed surfaces, mass, joint limits and sites.

# src/models/weapons/AutoMovieArchetypeStagePercussionRifle.ts#AutoMovieArchetypeStagePercussionRifle.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeStagePercussionRifle.create` forwards directly to `createStagePercussionRifleArchetype(params)`; that producer declares the rifle's dimensions, parts, connections, sites, physics and own formulas for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeStagePercussionRifle.create` has no body work beyond `createStagePercussionRifleArchetype(params)`; the producer path consists of declaration and cited data helpers plus genuine model-compiler services, with no hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeStagePercussionRifle.create` builds the family's declared model through the public model compiler; `implementCases.ts` case "implement-stage-percussion-rifle" checks its feature promises; the common case checker verifies each built model's closed surfaces, mass, joint limits and sites.

# src/models/weapons/AutoMovieArchetypeStagePouch.ts#AutoMovieArchetypeStagePouch.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeStagePouch.create` delegates to `createStagePouchArchetype(params, seed)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeStagePouch.create`, the path through `createStagePouchArchetype(params, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeStagePouch.create` builds the family's declared model through the public model compiler and returns independent findings for out-of-contract inputs; `stagePouchCases.ts` cases "stage-pouch-full", "stage-pouch-seven-places" check its feature promises; `stagePouchCases.ts` cases "stage-pouch-no-places", "stage-pouch-too-many-places", "stage-pouch-part-of-a-place" check that it refuses out-of-contract inputs; `archetypeFamilies.test.ts` checks the `AutoMovieArchetypeHolster` family entries' default builds, band extrema and out-of-band refusals; the common case checker verifies each built model's closed surfaces, mass, joint limits and sites.

# src/models/weapons/AutoMovieArchetypeStageQuiver.ts#AutoMovieArchetypeStageQuiver.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeStageQuiver.create` evaluates `createStageQuiverArchetype(params, seed)`; its producer supplies the quiver declaration and the model compiler computes geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeStageQuiver.create`, the `createStageQuiverArchetype(params, seed)` delegation leads only to family declaration data and genuine model-compiler services; no helper renames or hides an old family calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeStageQuiver.create` builds the family's declared model through the public model compiler and returns independent findings for out-of-contract inputs; `carriedCases.ts` case "carried-stage-quiver" checks its feature promises; `archetypeFamilies.test.ts` checks the `AutoMovieArchetypeHolster` family entries' default builds, band extrema and out-of-band refusals; the common case checker verifies each built model's closed surfaces, mass, joint limits and sites.

# src/models/weapons/AutoMovieArchetypeStageRoundProp.ts#AutoMovieArchetypeStageRoundProp.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeStageRoundProp.create` only returns `createProjectileArchetype({ ...params, kind: "roundShot" }, seed)`; the projectile producer selects the round-shot declaration, supplies its cited flight data, and lets the model compiler compute the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeStageRoundProp.create` reaches only the projectile producer's round-shot declaration, cited flight-data helper and genuine model-compiler services; no moved calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeStageRoundProp.create` builds the family's declared model through the public model compiler and returns independent findings for out-of-contract inputs; `pocketCases.ts` case "pocket-stage-round" checks its feature promises; `archetypeFamilies.test.ts` checks the `AutoMovieArchetypeProjectile` family entries' default builds, band extrema and out-of-band refusals; the common case checker verifies each built model's closed surfaces, mass, joint limits and sites.

# src/models/weapons/AutoMovieArchetypeStageShaftToken.ts#AutoMovieArchetypeStageShaftToken.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeStageShaftToken.create` forwards directly to `createProjectileArchetype(params as AutoMovieArchetypeProjectile.IParams, seed)`; the projectile producer selects the arrow or bolt declaration and flight data for the model compiler to resolve.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeStageShaftToken.create` has no body work beyond that projectile producer call; the route reaches the shaft-token declaration, cited flight-data helper and genuine model-compiler services, with no hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeStageShaftToken.create` builds the family's declared model through the public model compiler and returns independent findings for out-of-contract inputs; `carriedCases.ts` case "carried-stage-shaft-token" checks its feature promises; `archetypeFamilies.test.ts` checks the `AutoMovieArchetypeProjectile` family entries' default builds, band extrema and out-of-band refusals; the common case checker verifies each built model's closed surfaces, mass, joint limits and sites.

# src/models/weapons/AutoMovieArchetypeStageStockBowProp.ts#AutoMovieArchetypeStageStockBowProp.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeStageStockBowProp.create` delegates to `createBowArchetype({ ...params, kind: "crossbow" }, seed)`, leaving declaration data and own-dimension formulas to the bow producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeStageStockBowProp.create`, the path through `createBowArchetype({ ...params, kind: "crossbow" }, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeStageStockBowProp.create` builds the family's declared model through the public model compiler and returns independent findings for out-of-contract inputs; `carriedCases.ts` case "carried-stage-stock-bow" checks its feature promises; `archetypeFamilies.test.ts` checks the `AutoMovieArchetypeBow` family entries' default builds, band extrema and out-of-band refusals; the common case checker verifies each built model's closed surfaces, mass, joint limits and sites.

# src/models/weapons/AutoMovieArchetypeStageStoneProp.ts#AutoMovieArchetypeStageStoneProp.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeStageStoneProp.create` evaluates `createProjectileArchetype({ ...params, kind: "stone" }, seed)`; its projectile producer selects the stone declaration and cited flight data, and the model compiler computes geometry, contacts, mass and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeStageStoneProp.create`, the projectile producer route reaches the stone declaration, its own diameter/mass formula and cited flight data plus genuine model-compiler services; no helper hides an old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeStageStoneProp.create` builds the family's declared model through the public model compiler and returns independent findings for out-of-contract inputs; `pocketCases.ts` case "pocket-stage-stone" checks its feature promises; `archetypeFamilies.test.ts` checks the `AutoMovieArchetypeProjectile` family entries' default builds, band extrema and out-of-band refusals; the common case checker verifies each built model's closed surfaces, mass, joint limits and sites.

# src/models/weapons/AutoMovieArchetypeSword.ts#AutoMovieArchetypeSword.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeSword.create` only returns `createSwordArchetype(params, seed)`; the producer path declares the sword family's dimensions, parts, connections, joints, sites, physics and own formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeSword.create` reaches only `createSwordArchetype` and its declaration/data helpers plus genuine model-compiler services; no moved or hidden calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeSword.create` builds the family's declared model through the public model compiler and returns independent findings for out-of-contract inputs; `strikingCases.ts` case "weapon-sword-longsword" checks its feature promises; `archetypeFamilies.test.ts` checks its default builds, band extrema and out-of-band refusals; the common case checker verifies each built model's closed surfaces, mass, joint limits and sites.

# src/models/weapons/AutoMovieArchetypeWeaponLoop.ts#AutoMovieArchetypeWeaponLoop.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeWeaponLoop.create` forwards directly to `createWeaponLoopArchetype(params, seed)`; that producer declares the weapon-loop family's dimensions, parts, connections, sites, physics and own formulas for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeWeaponLoop.create` has no body work beyond `createWeaponLoopArchetype(params, seed)`; the producer path consists of declaration and cited data helpers plus genuine model-compiler services, with no hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeWeaponLoop.create` builds the family's declared model through the public model compiler and returns independent findings for out-of-contract inputs; `carriedCases.ts` case "carried-weapon-loop" checks its feature promises; `archetypeFamilies.test.ts` checks its default builds, band extrema and out-of-band refusals; the common case checker verifies each built model's closed surfaces, mass, joint limits and sites.

# src/models/weapons/AutoMovieArchetypeWeaponRack.ts#AutoMovieArchetypeWeaponRack.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeWeaponRack.create` delegates to `createWeaponRackArchetype(params, seed)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeWeaponRack.create`, the path through `createWeaponRackArchetype(params, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeWeaponRack.create` builds the family's declared model through the public model compiler and returns independent findings for out-of-contract inputs; `strikingCases.ts` case "weapon-rack" checks its feature promises; `archetypeFamilies.test.ts` checks its default builds, band extrema and out-of-band refusals; the common case checker verifies each built model's closed surfaces, mass, joint limits and sites.

# src/models/siege/AutoMovieArchetypeTrebuchet.ts#AutoMovieArchetypeTrebuchet.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeTrebuchet.create` evaluates `createSiegeEngineArchetype({ ...params, id: params?.id ?? "trebuchet", kind: "trebuchet" }, seed)`; the selected producer supplies the trebuchet declaration and the model compiler computes geometry, placement, contacts, mass and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeTrebuchet.create`, that producer route passes only declaration and cited data helpers to genuine model-compiler services; no helper renames or hides an old trebuchet calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeTrebuchet.create` builds the family's declared model through the public model compiler and returns independent findings for out-of-contract inputs; `implementCases.ts` case "implement-trebuchet" checks its feature promises; `archetypeFamilies.test.ts` checks its default builds, band extrema and out-of-band refusals; the common case checker verifies each built model's closed surfaces, mass, joint limits and sites.

# src/models/archery/AutoMovieArchetypeArrow.ts#AutoMovieArchetypeArrow.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeArrow.create` only returns `createArrowArchetype(params, seed)`; the producer draws the arrow's read figures, declares dimensions, parts, connections, sites, physics and cited flight data, and lets the model compiler compute the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeArrow.create` reaches arrow declaration helpers, the cited flight-data helper and genuine model-compiler services; no renamed or moved calculation appears on that path.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeArrow.create` builds the family's declared model through the public model compiler and returns independent findings for out-of-contract inputs; `carriedCases.ts` case "carried-arrow" checks its feature promises; `archetypeFamilies.test.ts` checks its default builds, band extrema and out-of-band refusals; the common case checker verifies each built model's closed surfaces, mass, joint limits and sites.

# src/models/weapons/AutoMovieArchetypeClub.ts#AutoMovieArchetypeClub.IProducers.bat

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeClub.IProducers.bat` is a type-only callable signature for the bat producer; the runtime `PRODUCERS` binding returns `AutoMovieArchetypeBaseballBat.create`, which delegates the bat declaration to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeClub.IProducers.bat` signature contains no function body, and its runtime binding points directly at `AutoMovieArchetypeBaseballBat.create`; no calculation is hidden in this interface member.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeClub.IProducers.bat` types the `bat` producer selector and resolves at run time to `AutoMovieArchetypeBaseballBat.create`, which builds the family's declared model through the public model compiler and returns independent findings for out-of-contract inputs; `swungCases.ts` case "swung-baseball-bat" checks its feature promises; `archetypeFamilies.test.ts` checks the `AutoMovieArchetypeClub` family entries' default builds, band extrema and out-of-band refusals; the common case checker verifies each built model's closed surfaces, mass, joint limits and sites.

# src/models/weapons/AutoMovieArchetypeClub.ts#AutoMovieArchetypeClub.IProducers.baton

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeClub.IProducers.baton` types the practice-baton producer callback, and the runtime `PRODUCERS` entry returns `AutoMovieArchetypePracticeBaton.create`, which supplies the baton declaration to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeClub.IProducers.baton` member has no implementation body; its `PRODUCERS` getter only returns `AutoMovieArchetypePracticeBaton.create`, so no calculation path exists in the signature.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeClub.IProducers.baton` types the `baton` producer selector and resolves at run time to `AutoMovieArchetypePracticeBaton.create`, which builds the family's declared model through the public model compiler and returns independent findings for out-of-contract inputs; `strikingCases.ts` case "weapon-practice-baton" checks its feature promises; `archetypeFamilies.test.ts` checks the `AutoMovieArchetypeClub` family entries' default builds, band extrema and out-of-band refusals; the common case checker verifies each built model's closed surfaces, mass, joint limits and sites.