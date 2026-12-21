# src/models/animals/equine/AutoMovieArchetypeEquine.ts#AutoMovieArchetypeEquine.equid

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Function `AutoMovieArchetypeEquine.equid` passes the supplied equid profile to `createEquidArchetype` and returns an `IAutoMovieModelDeclaration` containing the profile's dimension bands, tack parts, connections, joints, sites, materials and mass properties for the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Every helper on the `AutoMovieArchetypeEquine.equid` path emits plain profile, tack and draw declaration data only, leaving drawing, band validation, rigging, mass properties and contact frames to the model compiler.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeEquine.equid` builds an equid from a supplied profile and refuses dimensions outside its profile bands; `AutoMovieArchetypeEquine.test.ts` creates a horse-profile equid through the public entry, checks its shared model laws and refuses an out-of-band withers height.

# src/models/animals/equine/AutoMovieArchetypeFoal.ts#AutoMovieArchetypeFoal.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Factory `AutoMovieArchetypeFoal.create` builds the foal profile and age-range limits and returns an `IAutoMovieModelDeclaration` through `createEquidArchetype`, declaring the foal's age-bounded bands, body parts, tack and mass for the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Helpers on the `AutoMovieArchetypeFoal.create` path assemble plain profile, age-limit and tack declaration data only, leaving age admission, dimension resolution, geometry and mass calculation to the model compiler.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeFoal.create` builds the foal from age, mature height and tack and refuses ages outside birth to weaning; `foal.test.ts` checks its taller-with-age and larger-mature-size bodies and age refusal.

# src/models/animals/equine/AutoMovieArchetypeGroomingBrush.ts#AutoMovieArchetypeGroomingBrush.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Factory `AutoMovieArchetypeGroomingBrush.create` delegates to `createGroomingBrushArchetype` and returns an `IAutoMovieModelDeclaration` carrying `GROOMING_BRUSH_BANDS`, bristle and back boxes, connections, grip site and mass for the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Helper `createGroomingBrushArchetype` emits only plain box, connection, site and mass-limit declaration records, leaving dimension drawing, placement, contact frames and inertia to the model compiler.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeGroomingBrush.create` builds the two body brushes from its bristle and free dimensions; `archetypeFamilies.test.ts` checks the sound default, band extrema and out-of-band refusals under the shared model laws, and `animalAndAircraftModels.test.ts` checks the 40-seed dimension bands, grounded bristles, top grip and length refusal.

# src/models/animals/equine/AutoMovieArchetypeHalter.ts#AutoMovieArchetypeHalter.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Factory `AutoMovieArchetypeHalter.create` delegates to `declareHalter`, returning an `IAutoMovieModelDeclaration` with fitted head-length and radius limits, strap parts, connections, sites and mass for the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Helper `declareHalter` emits plain strap dimensions, arithmetic expressions, anchor rows and limits as declaration data without solving head clearance, geometry or placement locally.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeHalter.create` fits its straps round the supplied head with the seat at the poll and the grip on the crown; `halterCases.ts` checks the public cases `"halter-fits-a-head"` for clearance, extent and contact places, and `"halter-refuses-a-head-without-size"` for the zero head refusal.

# src/models/animals/equine/AutoMovieArchetypeHobble.ts#AutoMovieArchetypeHobble.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Factory `AutoMovieArchetypeHobble.create` delegates to `declareHobble`, returning an `IAutoMovieModelDeclaration` with cannon-radius and strap-length limits, a separation constraint, two cuff declarations and a connecting line for the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Helper `declareHobble` normalizes the argument form and emits plain cuff, constraint and taut-line declaration records without running any local solver, placement or geometry computation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeHobble.create` builds two cuffs a strap's length apart with the built-in taut line between them; `hobble.test.ts` checks the cuff separation and equivalence of both call forms, while `AutoMovieArchetype.test.ts` reads the strap line and checks the nonpositive-cannon and too-short-strap refusals.

# src/models/animals/equine/AutoMovieArchetypeLungeWhip.ts#AutoMovieArchetypeLungeWhip.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Factory `AutoMovieArchetypeLungeWhip.create` delegates to `declareLungeWhip`, returning an `IAutoMovieModelDeclaration` with an empty draw unit set, handle and stock parts, grip site and stock mass for the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Helper `declareLungeWhip` returns only plain shaft, grip-site and mass declaration records without invoking any local solver, mesh builder or placement routine.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeLungeWhip.create` builds the handle and stock as one upright shaft with the grip at the handle's middle surface; `lungeWhip.test.ts` checks the grip frame, joint shaft continuity and repeated construction of the public model.

# src/models/animals/equine/AutoMovieArchetypeEquinePackLoad.ts#AutoMovieArchetypeEquinePackLoad.prepare

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Function `AutoMovieArchetypeEquinePackLoad.prepare` delegates to `prepareEquinePackLoadArchetype`, returning two shared `leftLoad` and `rightLoad` `IAutoMovieModelDeclaration` box declarations bounded by the supplied pack pad's `along` and `across / 2` limits for the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Helper `prepareEquinePackLoadArchetype` binds the box width, thickness, height and mass to named dimensions inside plain declaration limits derived from `pad.along` and `pad.across / 2`, leaving dimension validation, placement and inertia to the model compiler.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeEquinePackLoad.prepare` builds the paired side load boxes from the fitted horse's pad contacts and the stated dimensions and mass; `packLoad.test.ts` checks each box's size, inner face and mass, the refusals for each bad dimension and the refusal on a horse without pack tack.

# src/models/animals/equine/AutoMovieArchetypePony.ts#AutoMovieArchetypePony.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Factory `AutoMovieArchetypePony.create` passes the pony profile and measured breed choices to `createEquidArchetype`, returning an `IAutoMovieModelDeclaration` with pony bands, bone proportions, tack parts and mass for the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Helpers for `AutoMovieArchetypePony.create` assemble pony breed profile and option declaration records only, leaving breed selection, bone assembly, contact frames and mass calculation to the model compiler.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypePony.create` draws a measured pony breed's height and build and declares its bone proportions and tack; `archetypeFamilies.test.ts` exercises its sound default, bands and refusals (currently reporting the recorded tempo band), `equidBones.test.ts` checks the provisional bone laws and refusals, and `domesticAnimalCases.ts` checks its ground contact.
