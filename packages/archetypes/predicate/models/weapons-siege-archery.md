# src/models/weapons/AutoMovieArchetypeArmour.ts#AutoMovieArchetypeArmour.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeArmour.create` returns `createWornArmour<Dimension>(ARMOUR_KINDS, params, seed)`, whose shell declarations for helmets, brimmed helmets, torsos, gauntlets and limb guards pass only dimensions, parts, connections, sites, physics and own formulas to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeArmour.create` route through `createWornArmour<Dimension>` reaches the shell declaration helpers and the genuine model-compiler services `draw`, `derive`, `rectangularTube` and `compile`; no moved armour calculation is hidden there.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeArmour.create` builds a piece of armour of the chosen kind, worn at a socket on the model origin. `personalCases.ts` case "personal-armour-cuirass" builds a cuirass from seed 1 and checks that its wear socket sits at the model origin. `archetypeFamilies.test.ts` checks that each banded armour dimension at its band's extremes builds and outside its band is refused. `AutoMovieArchetypeArmour.fit.test.ts` checks that an unfitted cuirass keeps Met 22359's envelope and weight, that a fitted closed helmet reports twice the head radius, three-quarter-inch pad and plate as its width and depth with its plate outside that radius, that a fitted cuirass spans the chest by its plate and the waist to the shoulders, that a vambrace and a greave touch their limb's radius plus the plate along the covered length, and that a mail shirt keeps Met 34324's length with one wall all round the chest.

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

The `AutoMovieArchetypeBow.create` builds a braced bow of the chosen kind. `carriedCases.ts` case "carried-bow-longbow" checks that a longbow stands braced on its lower tip and that its mass is its recorded `mass` dimension.

# src/models/weapons/AutoMovieArchetypeCannon.ts#AutoMovieArchetypeCannon.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeCannon.create` forwards directly to `createCannonArchetype(params, seed)`; that producer declares the cannon family's dimensions, parts, connections, joints, sites, physics and own formulas for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeCannon.create` has no body work beyond `createCannonArchetype(params, seed)`; every helper on its producer route is declaration data or a genuine model-compiler service, never a hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeCannon.create` builds a field gun on its carriage or a mortar on its bed. `AutoMovieArchetypeCannon.test.ts` checks the 6-pdr field gun against the 1862 Ordnance Manual: trunnions 43.1 in up and 0.5 in behind the axle on 57 in wheels 60 in apart, and a vent through the breech's top at 80 degrees. It also checks elevation from 8 degrees down to 12 up and no further (p. 74), the screw's head kept under the base ring, the cascabel closing the breech from behind with the base ring 60 in from the muzzle's face (p. 19), the muzzle 5.91 in ahead of the wheels and the trail on the ground, every wheel's spokes on its outer face, a lanyard drawn 12 ft behind the primer, and each mortar weighing its piece and bed. `implementCases.ts` case "implement-cannon-field-gun" checks the gun standing on wheels and trail with its muzzle forward along +Z at rest.

# src/models/weapons/AutoMovieArchetypeClub.ts#AutoMovieArchetypeClub.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeClub.create` delegates to `createClubArchetype(params, seed)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeClub.create`, the path through `createClubArchetype(params, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeClub.create` selects a baseball bat or a practice baton by `kind`. `AutoMovieArchetypeClub.test.ts` checks that each kind, at seeds 1 and 7, builds the same measured body as its own family, and that each kind's banded dimension at twice its maximum is refused with a finding naming it. `strikingCases.ts` case "weapon-club-bat" checks that the selected bat's sweet spot lies within Nathan, Smith and Russell's 5 to 6 in below its tip and its strike face points out along +Z.

# src/models/weapons/AutoMovieArchetypeCostumeCuirass.ts#AutoMovieArchetypeCostumeCuirass.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeCostumeCuirass.create` evaluates `createCostumeCuirassArchetype(params, seed)`; its producer selects the cuirass armour producer and supplies the family declaration for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeCostumeCuirass.create`, the `createCostumeCuirassArchetype(params, seed)` delegation leads only to the shared armour producer, declaration data and genuine model-compiler services; no helper hides an old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeCostumeCuirass.create` builds a costume cuirass worn at a socket on the model origin. `personalCases.ts` case "personal-costume-cuirass" builds it from seed 1 with no parameters and checks that the cuirass's wear socket sits at the model origin.

# src/models/weapons/AutoMovieArchetypeCostumeGauntlet.ts#AutoMovieArchetypeCostumeGauntlet.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeCostumeGauntlet.create` only returns `createCostumeGauntletArchetype(params, seed)`; the producer selects the gauntlet armour declaration and the model compiler computes geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeCostumeGauntlet.create` reaches only `createCostumeGauntletArchetype`, the shared armour producer and declaration helpers plus genuine model-compiler services; no moved calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeCostumeGauntlet.create` builds a costume gauntlet worn at a socket on the model origin. `personalCases.ts` case "personal-costume-gauntlet" builds it from seed 1 with no parameters and checks that the gauntlet's wear socket sits at the model origin.

# src/models/weapons/AutoMovieArchetypeCostumeGreave.ts#AutoMovieArchetypeCostumeGreave.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeCostumeGreave.create` forwards directly to `createCostumeGreaveArchetype(params, seed)`; that producer selects the greave armour declaration and lets the model compiler compute the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeCostumeGreave.create` has no body work beyond `createCostumeGreaveArchetype(params, seed)`; the shared armour declaration and producer path reach only genuine model-compiler services and data, with no hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeCostumeGreave.create` builds a costume greave worn at a socket on the model origin. `personalCases.ts` case "personal-costume-greave" builds it from seed 1 with no parameters and checks that the greave's wear socket sits at the model origin.

# src/models/weapons/AutoMovieArchetypeCostumeHelmet.ts#AutoMovieArchetypeCostumeHelmet.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeCostumeHelmet.create` delegates to `createCostumeHelmetArchetype(params, seed)`, whose producer selects the helmet armour declaration and leaves computed geometry, mass and contacts to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeCostumeHelmet.create`, the path through `createCostumeHelmetArchetype(params, seed)` contains the shared armour producer, declaration builders and model-compiler services only; it holds no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeCostumeHelmet.create` builds a costume helmet worn at a socket on the model origin. `personalCases.ts` case "personal-costume-helmet" checks that the helmet's wear socket sits at the model origin.

# src/models/weapons/AutoMovieArchetypeCostumeMail.ts#AutoMovieArchetypeCostumeMail.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeCostumeMail.create` evaluates `createCostumeMailArchetype(params, seed)`; its producer selects the mail-shirt declaration, whose own wall formula and armour data the model compiler resolves into the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeCostumeMail.create`, the `createCostumeMailArchetype(params, seed)` route reaches the shared armour declaration and genuine model-compiler services only; no moved calculation is hidden in its helpers.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeCostumeMail.create` builds a costume mail shirt worn at a socket on the model origin. `personalCases.ts` case "personal-costume-mail" builds it from seed 1 with no parameters and checks that the mail's wear socket sits at the model origin.

# src/models/weapons/AutoMovieArchetypeCostumeVambrace.ts#AutoMovieArchetypeCostumeVambrace.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeCostumeVambrace.create` only returns `createCostumeVambraceArchetype(params, seed)`; the producer selects the vambrace armour declaration and the model compiler computes geometry, placement, contacts, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeCostumeVambrace.create` reaches only `createCostumeVambraceArchetype`, its shared armour declaration path and genuine model-compiler services; no moved or hidden calculation sits there.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeCostumeVambrace.create` builds a costume vambrace worn at a socket on the model origin. `personalCases.ts` case "personal-costume-vambrace" builds it from seed 1 with no parameters and checks that the vambrace's wear socket sits at the model origin.

# src/models/weapons/AutoMovieArchetypeHandgun.ts#AutoMovieArchetypeHandgun.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeHandgun.create` forwards directly to `createHandgunArchetype(params, seed)`; the producer selects the pistol, revolver or flintlock-pistol declaration and lets the model compiler compute the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeHandgun.create` has no body work beyond `createHandgunArchetype(params, seed)`; the frame/model draw, declarations and genuine model-compiler services on that route contain no hidden moved calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeHandgun.create` builds a pistol or revolver whose working parts move on their joints. `AutoMovieArchetypeHandgun.test.ts` checks that a loaded G17 weighs its magazine's 237 g more than an empty one, that a pistol's slide and sights draw back while the muzzle stays, and that a revolver brings the next chamber to the last one's place as the hammer reaches full cock. `implementCases.ts` case "implement-handgun-fullsize" checks a full-size pistol spanning its length from backstrap to muzzle, its trigger its reach ahead of the backstrap, and its muzzle facing +Z.

# src/models/weapons/AutoMovieArchetypeHolster.ts#AutoMovieArchetypeHolster.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeHolster.create` delegates to `createHolsterArchetype(params, seed)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeHolster.create`, the path through `createHolsterArchetype(params, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeHolster.create` builds a belt holster whose handgun socket rides above the belt line. `carriedCases.ts` case "carried-holster-low-ride" checks that the belt loop hangs at the origin and that the socket stands its ride above the belt line, facing up.

# src/models/weapons/AutoMovieArchetypeLongGun.ts#AutoMovieArchetypeLongGun.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeLongGun.create` evaluates `createLongGunArchetype(params, seed)`; its producer draws the lock/model figures, compiles the long-gun declaration and returns geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeLongGun.create`, the `createLongGunArchetype(params, seed)` delegation leads only to long-gun declaration helpers, cited data and genuine model-compiler services; no helper renames or hides an old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeLongGun.create` builds a rifle, carbine, musket or shotgun lying from its butt to its muzzle. `AutoMovieArchetypeLongGun.test.ts` checks that a Kar 98k takes its printed length and barrel whole, that every kind's receiver ends where its barrel starts and the barrel runs its drawn length to the muzzle, that a musket's ramrod draws out of its front pipe, and that a carbine's butt and a shotgun's fore-end ride their slides. `implementCases.ts` case "implement-long-gun-carbine" checks the butt plate at the origin and the muzzle at the gun's length facing +Z.

# src/models/weapons/AutoMovieArchetypeMagazine.ts#AutoMovieArchetypeMagazine.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeMagazine.create` only returns `createMagazineArchetype(params, seed)`; the producer path declares the magazine family's dimensions, parts, connections, sites, physics and own formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeMagazine.create` reaches only `createMagazineArchetype` and its declaration/data helpers plus genuine model-compiler services; no moved or hidden calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeMagazine.create` builds a magazine of the chosen kind with feed lips at its top. `carriedCases.ts` case "carried-magazine-pistol" checks that a pistol magazine stands on its base plate, is its length tall, and has feed lips topping it at that length and facing up.

# src/models/weapons/AutoMovieArchetypePell.ts#AutoMovieArchetypePell.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypePell.create` forwards directly to `createPellArchetype(params, seed)`; that producer declares the pell family's dimensions, parts, connections, sites, physics and own formulas for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypePell.create` has no body work beyond `createPellArchetype(params, seed)`; the producer path consists of declaration and cited data helpers plus genuine model-compiler services, with no hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypePell.create` builds a practice post standing on the ground with a target face toward the striker. `strikingCases.ts` case "weapon-pell" checks that the post stands on the ground at the origin, stands its height tall with its top at that height, and that the target faces the striker along +Z.

# src/models/weapons/AutoMovieArchetypePolearm.ts#AutoMovieArchetypePolearm.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypePolearm.create` delegates to `createPolearmArchetype(params, seed)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypePolearm.create`, the path through `createPolearmArchetype(params, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypePolearm.create` builds a staff, spear or lance from its butt to its point. `AutoMovieArchetypePolearm.test.ts` checks that a lance's tip reaches the Pattern 1894's overall 2.76 m whatever head it draws, and that its grip lies behind its centre of mass. It also checks that a staff and a spear stay inside their cited lengths over 200 seeds. `strikingCases.ts` case "weapon-polearm-spear" checks a spear's butt at the origin and its point topping the shaft and head.

# src/models/weapons/AutoMovieArchetypePracticeBaton.ts#AutoMovieArchetypePracticeBaton.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypePracticeBaton.create` evaluates `createPracticeBatonArchetype(params, seed)`; its producer supplies the practice-baton declaration and the model compiler computes geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypePracticeBaton.create`, the `createPracticeBatonArchetype(params, seed)` delegation leads only to family declaration data and genuine model-compiler services; no helper renames or hides an old family calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypePracticeBaton.create` builds a practice baton marked where it strikes. `strikingCases.ts` case "weapon-practice-baton" checks that the baton stands on its butt at the origin, stands its length, and has a strike mark facing out along +Z.

# src/models/weapons/AutoMovieArchetypeProjectile.ts#AutoMovieArchetypeProjectile.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Factory `AutoMovieArchetypeProjectile.create` returns `createProjectileArchetype(params, seed)`, returning an `IAutoMovieModelDeclaration` directly with named bands, explicit required limits for unstated measurements, the compiler `Sphere.specificGravityDiameter` law for stones, and circular drag references `{ type: "circle", diameter }`. The model compiler resolves all draws, laws, geometry, mass properties and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Helpers `createProjectileArchetype`, `declareProjectileBall`, `declareProjectileCartridge` and `declareProjectileShaft` emit plain declaration nodes and arithmetic over named dimensions only; no local draw, derive, compilation or provisional estimate remains.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The projectile factory `AutoMovieArchetypeProjectile.create` declares thrown, shot and loaded projectiles with their contacts and physics. `carriedCases.ts` case "carried-projectile-ball" checks that a ball rests on the floor, spans its diameter and centres its body grip across that diameter. `AutoMovieArchetypeProjectile.test.ts` checks stage stone diameter and centre via `Sphere.specificGravityDiameter`, refusal of fixed stone diameter, explicit measurement requirements for NMM 11461 and Met 33754 bolts, round shot circular drag, and explicit unmeasured inputs on ball, grenade and cartridge.

# src/models/weapons/AutoMovieArchetypeShield.ts#AutoMovieArchetypeShield.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeShield.create` delegates to `createShieldArchetype(params, seed)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeShield.create`, the path through `createShieldArchetype(params, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeShield.create` builds a buckler or round shield held by a grip behind its board. `AutoMovieArchetypeShield.test.ts` checks that the grip bar sets against the board's back, that the shield slings from behind its backmost grip or strap, and that bucklers and round shields stay inside their cited diameters and weights over 200 seeds. `carriedCases.ts` case "carried-shield-round" checks a face looking out along +Z, as high as the diameter, with the slung socket behind at -Z.

# src/models/weapons/AutoMovieArchetypeSiegeEngine.ts#AutoMovieArchetypeSiegeEngine.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeSiegeEngine.create` evaluates `createSiegeEngineArchetype(params, seed)`; its producer supplies the siege-engine declaration and the model compiler computes geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeSiegeEngine.create`, the `createSiegeEngineArchetype(params, seed)` delegation leads only to family declaration data and genuine model-compiler services; no helper renames or hides an old family calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeSiegeEngine.create` builds a siege engine of the chosen kind on its base. `implementCases.ts` case "implement-siege-engine-trebuchet" checks that the engine stands on its base and that the throwing arm hinges at the axle height.

# src/models/weapons/AutoMovieArchetypeStageBallProp.ts#AutoMovieArchetypeStageBallProp.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Factory `AutoMovieArchetypeStageBallProp.create` forwards to `createProjectileArchetype({ ...params, kind: "ball" }, seed)` and returns an `IAutoMovieModelDeclaration` requiring explicit diameter and mass limits; the model compiler computes geometry, contacts, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The stage-ball wrapper `AutoMovieArchetypeStageBallProp.create` reaches only the projectile declaration builders with plain dimension bindings and no local draw, derive or compile calls.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The ball-prop factory `AutoMovieArchetypeStageBallProp.create` declares a stage ball prop gripped around its body. `pocketCases.ts` case "pocket-stage-ball" checks that the ball rests at height zero, spans its diameter and centres its body grip. `AutoMovieArchetypeProjectile.test.ts` checks explicit diameter and mass admission and missing-input refusal.

# src/models/weapons/AutoMovieArchetypeStageBayonet.ts#AutoMovieArchetypeStageBayonet.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeStageBayonet.create` forwards directly to `createStageBayonetArchetype(params)`; that producer declares the fixed stage-bayonet dimensions, parts, connections, sites and physics for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeStageBayonet.create` has no body work beyond `createStageBayonetArchetype(params)`; the producer path consists of declaration and cited data helpers plus genuine model-compiler services, with no hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeStageBayonet.create` builds a socket bayonet that slides over a musket's barrel. `AutoMovieArchetypeStageBayonet.test.ts` checks that the inner face of each socket slab clears the musket's barrel radius by half a millimetre all round, and that the socket opens at the crank's rear end, hangs from the crank's top and is held at its middle. `implementCases.ts` case "implement-stage-bayonet" checks that the tip stands a blade length above the shoulder at the origin and runs out along +Y.

# src/models/weapons/AutoMovieArchetypeStageBladeCarrier.ts#AutoMovieArchetypeStageBladeCarrier.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeStageBladeCarrier.create` delegates to `createStageBladeCarrierArchetype(params, seed)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeStageBladeCarrier.create`, the path through `createStageBladeCarrierArchetype(params, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeStageBladeCarrier.create` builds a scabbard that holds a blade from its mouth down to its chape. `carriedCases.ts` case "carried-stage-blade-carrier" checks that the scabbard stands on its chape at the origin and spans its length, and that its mouth opens at that length facing up. `AutoMovieArchetypeStageBladeCarrier.test.ts` checks that a scabbard and a sheath stand their body of the drawn width and thickness under a throat with one lip all round, the mouth on the throat's top facing up and the hook on its wearer face facing -X.

# src/models/weapons/AutoMovieArchetypeStageCartridgeProp.ts#AutoMovieArchetypeStageCartridgeProp.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Factory `AutoMovieArchetypeStageCartridgeProp.create` forwards to `createProjectileArchetype({ ...params, kind: "cartridge" }, seed)` and returns an `IAutoMovieModelDeclaration` with cited length and mass bands and a required outer diameter limit; the model compiler computes geometry, contacts, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The cartridge-prop wrapper `AutoMovieArchetypeStageCartridgeProp.create` reaches only the cartridge declaration builder with plain dimension bindings and no local draw, derive or compile calls.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The cartridge factory `AutoMovieArchetypeStageCartridgeProp.create` declares a stage cartridge pinched at its middle. `pocketCases.ts` case "pocket-stage-cartridge" checks that the grip pinches the cartridge at mid-height and that the powder end stands at the cartridge's length. `AutoMovieArchetypeProjectile.test.ts` checks explicit diameter admission and missing-diameter refusal.

# src/models/weapons/AutoMovieArchetypeStageCasing.ts#AutoMovieArchetypeStageCasing.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeStageCasing.create` only returns `createStageCasingArchetype(params)`; the producer path declares the casing's dimensions, parts, connections, sites, physics and own formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeStageCasing.create` reaches only `createStageCasingArchetype` and its declaration/data helpers plus genuine model-compiler services; no moved or hidden calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeStageCasing.create` builds a spent cartridge casing open at its mouth. `pocketCases.ts` case "pocket-stage-casing" checks that the mouth opens at the casing's length and faces up.

# src/models/weapons/AutoMovieArchetypeStageGrenadeProp.ts#AutoMovieArchetypeStageGrenadeProp.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Factory `AutoMovieArchetypeStageGrenadeProp.create` forwards to `createProjectileArchetype({ ...params, kind: "grenade" }, seed)` and returns an `IAutoMovieModelDeclaration` with cited M67 body bands and a required `fuzeRadius` limit constrained to the body diameter; the model compiler computes geometry, contacts, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The grenade-prop wrapper `AutoMovieArchetypeStageGrenadeProp.create` reaches only the grenade declaration builder with plain dimension bindings and no local draw, derive, compile calls or fuze-ratio estimates.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The grenade factory `AutoMovieArchetypeStageGrenadeProp.create` declares a stage grenade gripped on its body. `pocketCases.ts` case "pocket-stage-grenade" checks resting height, diameter, overall length and body grip height. `AutoMovieArchetypeProjectile.test.ts` checks explicit `fuzeRadius` admission and refusal when omitted or wider than the sphere.

# src/models/weapons/AutoMovieArchetypeStageHandBowProp.ts#AutoMovieArchetypeStageHandBowProp.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeStageHandBowProp.create` delegates to `createBowArchetype(params, seed)`, leaving declaration data and own-dimension formulas to the bow producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeStageHandBowProp.create`, the path through `createBowArchetype(params, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeStageHandBowProp.create` builds a display hand bow. `carriedCases.ts` case "carried-stage-hand-bow" checks that the display bow stands on its lower tip and weighs its `mass` dimension.

# src/models/weapons/AutoMovieArchetypeStageHolster.ts#AutoMovieArchetypeStageHolster.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeStageHolster.create` evaluates `createStageHolsterArchetype(params, seed)`; its producer supplies the holster declaration and the model compiler computes geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeStageHolster.create`, the `createStageHolsterArchetype(params, seed)` delegation leads only to family declaration data and genuine model-compiler services; no helper renames or hides an old family calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeStageHolster.create` builds a stage holster that holds a pistol's socket at a chosen ride above the belt. `AutoMovieArchetypeStageHolster.test.ts` checks that the socket stands at the ride, that the pouch's top meets the ride and the pouch hangs its `depth` below, and that the socket lies within the pouch across. `carriedCases.ts` case "carried-stage-holster" checks a low-ride model's belt hook at the origin and its socket its ride above the belt, facing up.

# src/models/weapons/AutoMovieArchetypeStageMatchlock.ts#AutoMovieArchetypeStageMatchlock.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeStageMatchlock.create` only returns `createStageMatchlockArchetype(params)`; the producer path declares the matchlock's dimensions, parts, connections, sites, physics and own formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeStageMatchlock.create` reaches only `createStageMatchlockArchetype` and its declaration/data helpers plus genuine model-compiler services; no moved or hidden calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeStageMatchlock.create` builds a stage matchlock whose burning match hangs over its pan. `AutoMovieArchetypeStageMatchlock.test.ts` checks that the match's burning end lies within the pan's footprint and above its socket, and that the fore-stock starts under the barrel's rear while the barrel runs its length to the muzzle. `implementCases.ts` case "implement-stage-matchlock" checks that it runs from its butt at the origin, facing back along -Z, to its muzzle at its length, facing out along +Z.

# src/models/weapons/AutoMovieArchetypeStagePercussionRifle.ts#AutoMovieArchetypeStagePercussionRifle.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeStagePercussionRifle.create` forwards directly to `createStagePercussionRifleArchetype(params)`; that producer declares the rifle's dimensions, parts, connections, sites, physics and own formulas for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeStagePercussionRifle.create` has no body work beyond `createStagePercussionRifleArchetype(params)`; the producer path consists of declaration and cited data helpers plus genuine model-compiler services, with no hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeStagePercussionRifle.create` builds a stage percussion rifle with a cap seated on its nipple. `AutoMovieArchetypeStagePercussionRifle.test.ts` checks that the cap's socket stands on the nipple's top and a centimetre ahead of the breech, at the `length` less the `barrel` plus 0.01 m, and that the fore-stock starts under the barrel's rear while the barrel runs its length to the muzzle. `implementCases.ts` case "implement-stage-percussion-rifle" checks that it runs from its butt at the origin to its muzzle at its length, facing out along +Z.

# src/models/weapons/AutoMovieArchetypeStagePouch.ts#AutoMovieArchetypeStagePouch.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeStagePouch.create` delegates to `createStagePouchArchetype(params, seed)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeStagePouch.create`, the path through `createStagePouchArchetype(params, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeStagePouch.create` builds a cartridge box with a chosen number of places on its top. `stagePouchCases.ts` case "stage-pouch-full" checks that the box stands on the floor with every place on its top and each loop turned toward the wearer. Case "stage-pouch-seven-places" checks that `slot7` lies on the top of a seven-place box. Cases "stage-pouch-no-places", "stage-pouch-too-many-places" and "stage-pouch-part-of-a-place" check that 0, 21 and 2.5 places are refused.

# src/models/weapons/AutoMovieArchetypeStageQuiver.ts#AutoMovieArchetypeStageQuiver.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeStageQuiver.create` evaluates `createStageQuiverArchetype(params, seed)`; its producer supplies the quiver declaration and the model compiler computes geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeStageQuiver.create`, the `createStageQuiverArchetype(params, seed)` delegation leads only to family declaration data and genuine model-compiler services; no helper renames or hides an old family calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeStageQuiver.create` builds a quiver open at its mouth and hung from its back. `AutoMovieArchetypeStageQuiver.test.ts` checks that the socket opens at the mouth and that belt and strap hang from the back at the mouth and halfway down. `carriedCases.ts` case "carried-stage-quiver" checks that the quiver stands on its bottom, spans its length, and opens its top socket at that length facing up.

# src/models/weapons/AutoMovieArchetypeStageRoundProp.ts#AutoMovieArchetypeStageRoundProp.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Factory `AutoMovieArchetypeStageRoundProp.create` forwards to `createProjectileArchetype({ ...params, kind: "roundShot" }, seed)` and returns an `IAutoMovieModelDeclaration` selecting from the catalogued 6-pdr and 12-pdr figures with circular drag `{ type: "circle", diameter }`; the model compiler computes geometry, contacts, drag area, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The round-shot wrapper `AutoMovieArchetypeStageRoundProp.create` reaches only the round-shot declaration builder with plain dimension bindings and cited sphere drag coefficient, with no local draw, derive or compile calls.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The round-shot factory `AutoMovieArchetypeStageRoundProp.create` declares a round shot carried in two hands. `pocketCases.ts` case "pocket-stage-round" checks resting height, diameter and centred two-hand body grip. `AutoMovieArchetypeProjectile.test.ts` checks the cited 0.47 drag coefficient and circular drag area on `sixPounder`.

# src/models/weapons/AutoMovieArchetypeStageShaftToken.ts#AutoMovieArchetypeStageShaftToken.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Factory `AutoMovieArchetypeStageShaftToken.create` forwards to `createProjectileArchetype(params as AutoMovieArchetypeProjectile.IParams, seed)` and returns an `IAutoMovieModelDeclaration` with catalogued arrow and bolt figures and explicit limits for unstated measurements (`pinch`, AZ472 diameter, NMM 11461 head width and mass, Met 33754 shaft diameter); the model compiler resolves all draws, geometry, mass properties and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The shaft-token wrapper `AutoMovieArchetypeStageShaftToken.create` reaches only the shaft declaration builder with plain dimension arithmetic and no local draw, derive, compile calls or estimated bolt mass or head width.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The shaft-token factory `AutoMovieArchetypeStageShaftToken.create` declares an arrow or bolt shaft running from its nock to its tip. `carriedCases.ts` case "carried-stage-shaft-token" checks that the nock sits at the origin and the token stands from it to its tip at its length. `AutoMovieArchetypeProjectile.test.ts` checks NMM 11461 and Met 33754 bolt admission, explicit-measurement refusal and head-weighted centre of mass.

# src/models/weapons/AutoMovieArchetypeStageStockBowProp.ts#AutoMovieArchetypeStageStockBowProp.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeStageStockBowProp.create` delegates to `createBowArchetype({ ...params, kind: "crossbow" }, seed)`, leaving declaration data and own-dimension formulas to the bow producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeStageStockBowProp.create`, the path through `createBowArchetype({ ...params, kind: "crossbow" }, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeStageStockBowProp.create` builds a display crossbow on its stock. `carriedCases.ts` case "carried-stage-stock-bow" builds it from seed 1 and checks that the stock's butt stands at the origin along the stock and that the crossbow weighs its `mass` dimension.

# src/models/weapons/AutoMovieArchetypeStageStoneProp.ts#AutoMovieArchetypeStageStoneProp.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Factory `AutoMovieArchetypeStageStoneProp.create` forwards to `createProjectileArchetype({ ...params, kind: "stone" }, seed)` and returns an `IAutoMovieModelDeclaration` whose `diameter` is bound to the compiler's `Sphere.specificGravityDiameter` law over `mass` and `gravity`; the model compiler computes diameter, geometry, contacts, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The stone-prop wrapper `AutoMovieArchetypeStageStoneProp.create` delegates diameter derivation to `Sphere.specificGravityDiameter` in the draw declaration and emits no local draw, derive or compile calls.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The stone-prop factory `AutoMovieArchetypeStageStoneProp.create` declares a granite throwing stone held in one hand. `pocketCases.ts` case "pocket-stage-stone" checks resting height, diameter span and centred one-hand body grip. `AutoMovieArchetypeProjectile.test.ts` checks `Sphere.specificGravityDiameter` volume-mass conservation, grip centre, soil restitution and refusal of fixed diameter.

# src/models/weapons/AutoMovieArchetypeSword.ts#AutoMovieArchetypeSword.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeSword.create` only returns `createSwordArchetype(params, seed)`; the producer path declares the sword family's dimensions, parts, connections, joints, sites, physics and own formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeSword.create` reaches only `createSwordArchetype` and its declaration/data helpers plus genuine model-compiler services; no moved or hidden calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeSword.create` builds a straight or curved sword from its guard to its point. `AutoMovieArchetypeSword.test.ts` checks that the point ends a blade length from the guard, curved or straight, that every sword stays inside its cited dimensions over 200 seeds, and that every sword balances at its cited point above the guard. It also checks that a curved blade is edged on the outside of its curve and that a reverse grip turns end for end. `strikingCases.ts` case "weapon-sword-longsword" checks a longsword's true edge facing +Z.

# src/models/weapons/AutoMovieArchetypeWeaponLoop.ts#AutoMovieArchetypeWeaponLoop.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeWeaponLoop.create` forwards directly to `createWeaponLoopArchetype(params, seed)`; that producer declares the weapon-loop family's dimensions, parts, connections, sites, physics and own formulas for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeWeaponLoop.create` has no body work beyond `createWeaponLoopArchetype(params, seed)`; the producer path consists of declaration and cited data helpers plus genuine model-compiler services, with no hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeWeaponLoop.create` builds a loop that carries a weapon on the wearer. `carriedCases.ts` case "carried-weapon-loop" checks that a belt loop's opening stands at its top facing up and that its belt faces the wearer on -X. `AutoMovieArchetypeWeaponLoop.test.ts` checks that Rothco's ring opens 1.5 in between its four walls standing on the origin, under a strap whose top holds the belt hook facing the wearer, that every back sleeve opens wider than the 2.61 in bat of the Official Baseball Rules, and that a back sleeve's strap and belt sit at its middle inside its length.

# src/models/weapons/AutoMovieArchetypeWeaponRack.ts#AutoMovieArchetypeWeaponRack.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeWeaponRack.create` delegates to `createWeaponRackArchetype(params, seed)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeWeaponRack.create`, the path through `createWeaponRackArchetype(params, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeWeaponRack.create` builds a floor rack of six slots under a notched rail. `strikingCases.ts` case "weapon-rack" checks that the rack stands on the floor with its rail topping it at its height, that the six slots run in order along +X facing up, that each rail notch faces +Z, and that `rail1` stands over `slot1`. `AutoMovieArchetypeWeaponRack.test.ts` checks that Medieval Extreme's and Gladney's stands stand on the floor at their makers' width, depth and height, and that their six slots share the length between the posts evenly on the base's top, each under a notch in the rail's front facing +Z.

# src/models/siege/AutoMovieArchetypeTrebuchet.ts#AutoMovieArchetypeTrebuchet.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeTrebuchet.create` evaluates `createSiegeEngineArchetype({ ...params, id: params?.id ?? "trebuchet", kind: "trebuchet" }, seed)`; the selected producer supplies the trebuchet declaration and the model compiler computes geometry, placement, contacts, mass and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeTrebuchet.create`, that producer route passes only declaration and cited data helpers to genuine model-compiler services; no helper renames or hides an old trebuchet calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeTrebuchet.create` builds a trebuchet whose throwing arm turns on an axle above its base. `implementCases.ts` case "implement-trebuchet" builds it from seed 1 and checks that the trebuchet stands on its base and that the arm hinges at the axle height. `AutoMovieArchetypeTrebuchet.test.ts` checks in "offers the arm, counterweight, pin and winch joints and the pouch and frame sites" that seeds 1 and 7 offer those affordances, in "raises the pouch from the cocked arm to the release, and the counterweight's coupled hinge keeps it plumb" that the pouch stands higher at the release than cocked and the counterweight stays upright at both, and in "refuses a counterweight beyond its band and an arm turned past its reach" both refusals.

# src/models/archery/AutoMovieArchetypeArrow.ts#AutoMovieArchetypeArrow.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Factory `AutoMovieArchetypeArrow.create` returns `createArrowArchetype(params, seed)`, returning an `IAutoMovieModelDeclaration` with cited length band, catalogued `westminster` and `az472` specimen figures, required `pinch` and AZ472 `diameter` limits, and optional circular drag `{ type: "circle", diameter }`; the model compiler computes draws, geometry, drag area, mass properties and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Helpers `createArrowArchetype` and `declareArrow` emit plain declaration nodes and arithmetic over named dimensions only, with no local draw, derive, compile calls or provisional pinch or drag defaults.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The arrow factory `AutoMovieArchetypeArrow.create` declares a war arrow from nock to point. `carriedCases.ts` case "carried-arrow" checks that `westminster` stands from its nock at the origin to its point at its length with the nock facing down and point up. `AutoMovieArchetypeArrow.test.ts` checks `westminster` and `az472` sites, aperture, specimen masses, circular drag area when `dragCoefficient` is authored, absence of drag when omitted, and refusal of out-of-band lengths, missing AZ472 diameter, invalid pinch or drag and unknown specimens.

# src/models/weapons/AutoMovieArchetypeClub.ts#AutoMovieArchetypeClub.IProducers.bat

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeClub.IProducers.bat` is a type-only callable signature for the bat producer; the runtime `PRODUCERS` binding returns `AutoMovieArchetypeBaseballBat.create`, which delegates the bat declaration to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeClub.IProducers.bat` signature contains no function body, and its runtime binding points directly at `AutoMovieArchetypeBaseballBat.create`; no calculation is hidden in this interface member.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeClub.IProducers.bat` names `AutoMovieArchetypeBaseballBat.create` as the bat's producer. `AutoMovieArchetypeClub.test.ts` checks that `AutoMovieArchetypeClub.create({ kind: "bat" })` builds the same body as that producer from seeds 1 and 7. `swungCases.ts` case "swung-baseball-bat" checks that the producer's default s154 bat is 35.2 in long with its sweet spot within Nathan, Smith and Russell's 5 to 6 in below the tip.

# src/models/weapons/AutoMovieArchetypeClub.ts#AutoMovieArchetypeClub.IProducers.baton

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeClub.IProducers.baton` types the practice-baton producer callback, and the runtime `PRODUCERS` entry returns `AutoMovieArchetypePracticeBaton.create`, which supplies the baton declaration to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeClub.IProducers.baton` member has no implementation body; its `PRODUCERS` getter only returns `AutoMovieArchetypePracticeBaton.create`, so no calculation path exists in the signature.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeClub.IProducers.baton` names `AutoMovieArchetypePracticeBaton.create` as the baton's producer. `AutoMovieArchetypeClub.test.ts` checks that `AutoMovieArchetypeClub.create({ kind: "baton" })` builds the same body as that producer from seeds 1 and 7 and refuses each baton band at twice its maximum. `strikingCases.ts` case "weapon-practice-baton" checks the producer's strike mark facing +Z.