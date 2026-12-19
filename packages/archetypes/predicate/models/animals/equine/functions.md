# src/models/animals/equine/AutoMovieArchetypeEquine.ts#AutoMovieArchetypeEquine.equid

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function passes the supplied profile to the shared equid producer, which chooses dimensions through `AutoMovieCoreModelCompiler.draw` and compiles only declared body, tack, connection, joint, site, material and mass records through `AutoMovieArchetype.compile`. The model compiler and shared quadruped base compute every placed part, mass, joint and contact.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Every helper on the path returns profile, tack or option declaration data; compiler-owned calls are the genuine model compiler draw, compile, derive and fixed-band services, with no hidden solver, search, loft, sweep, boolean, mass sum or placement routine.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeEquine.equid` builds an equid from a supplied profile and refuses dimensions outside its profile bands; `AutoMovieArchetypeEquine.test.ts` creates a horse-profile equid through the public entry, checks its shared model laws and refuses an out-of-band withers height.

# src/models/animals/equine/AutoMovieArchetypeEquine.ts#AutoMovieArchetypeEquine.mass

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The mass relation is declared as an own-dimension law and evaluated by `AutoMovieCoreModelCompiler.derive` from the stated height and girth; the model compiler computes the value, and no geometry or mass integration is computed in the family.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The helper holds a declared law and calls the genuine model compiler `derive` service; it does not sum volumes, solve, search or hide a calculation moved into an internal or compiler folder.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeEquine.mass` returns the warmblood-anchored mass from height and heart girth and scales as the cube when both lengths double; `AutoMovieArchetypeEquine.test.ts` checks the Jensen mean anchor and the doubling law.

# src/models/animals/equine/AutoMovieArchetypeFoal.ts#AutoMovieArchetypeFoal.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory admits the age range through `AutoMovieCoreModelCompiler.fits`, builds the foal profile from declared growth-law data, and passes the resulting profile to the shared equid producer, which draws dimensions with `AutoMovieCoreModelCompiler.draw` and compiles only declared records through `AutoMovieArchetype.compile`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers only build profile, band, growth and tack data; the age verdict and growth values come from genuine model compiler `fits` and `derive` services, and no loft, sweep, boolean, mass sum, solver or hidden placement runs on the path.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeFoal.create` builds the foal from age, mature height and tack and refuses ages outside birth to weaning; `foal.test.ts` checks its taller-with-age and larger-mature-size bodies and age refusal, while `AutoMovieArchetypeFoal.test.ts` checks the growth and profile inputs it consumes.

# src/models/animals/equine/AutoMovieArchetypeFoal.ts#AutoMovieArchetypeFoal.growth

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The growth fractions are declared as own-dimension laws from age and the cited birth and weaning values, and `AutoMovieCoreModelCompiler.derive` evaluates them; the family computes no geometry or separate model result.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The helper calls only the genuine model compiler `derive` service with a declared law; it holds no solver, curve fit, search or hidden calculation moved into another folder.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeFoal.growth` returns the withers, distal and trunk growth fractions at an age; `AutoMovieArchetypeFoal.test.ts` checks the 0.6 birth and 0.84 weaning withers fractions, the larger birth distal fraction, the linear midpoint and the trunk growth.

# src/models/animals/equine/AutoMovieArchetypeFoal.ts#AutoMovieArchetypeFoal.profile

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function returns a foal profile made of horse and foal proportion declaration data, with bone fractions scaled by own-dimension laws evaluated through `AutoMovieCoreModelCompiler.derive`; the model compiler builds the geometry and mass when the profile is compiled.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble profile records and apply genuine model compiler `derive` laws only; no geometry, placement, volume sum, solver or renamed internal calculation is present on the call path.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeFoal.profile` returns a foal profile carrying the stated withers height, horse archetype name and bone fractions scaled by each bone's growth over the withers' growth; `AutoMovieArchetypeFoal.test.ts` checks the finished profile's figures, distal and trunk scaling laws.

# src/models/animals/equine/AutoMovieArchetypeGroomingBrush.ts#AutoMovieArchetypeGroomingBrush.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory draws the brush's dimensions through `AutoMovieCoreModelCompiler.draw` and passes only declared boxes, connections, sites and mass to `AutoMovieArchetype.compile`; the model compiler computes the placed geometry, mass properties and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The declaration helpers only assemble box, connection and site records; the compiler-owned calls are genuine `AutoMovieCoreModelCompiler.draw` and `AutoMovieArchetype.compile` services, with no hidden loft, sweep, boolean, mass sum, solver or placement computation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeGroomingBrush.create` builds the two body brushes from its bristle and free dimensions; `archetypeFamilies.test.ts` checks the sound default, band extrema and out-of-band refusals under the shared model laws, and `animalAndAircraftModels.test.ts` checks the 40-seed dimension bands, grounded bristles, top grip and length refusal.

# src/models/animals/equine/AutoMovieArchetypeHalter.ts#AutoMovieArchetypeHalter.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory admits the fitted head length and radius as fixed dimensions through `AutoMovieCoreModelCompiler.draw` and compiles declared strap boxes, connections, sites and mass through `AutoMovieArchetype.compile`; the model compiler places the parts and computes geometry, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers declare the strap sizes and anchor rows using genuine model compiler `draw` and `derive` laws; no hidden solver, search, loft, sweep, boolean, mass sum or placement calculation remains.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeHalter.create` fits its straps round the supplied head with the seat at the poll and the grip on the crown; `halterCases.ts` checks the public cases `"halter-fits-a-head"` for clearance, extent and contact places, and `"halter-refuses-a-head-without-size"` for the zero head refusal.

# src/models/animals/equine/AutoMovieArchetypeHobble.ts#AutoMovieArchetypeHobble.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory admits the cannon radius and strap length through `AutoMovieCoreModelCompiler.draw` with a declared separation constraint and compiles the two cuff declarations and their line through `AutoMovieArchetype.compile`; the model compiler computes the geometry, placement and mass.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The overloaded entry only selects the argument form, and the helper builds declaration rows and an own-dimension law evaluated by the genuine model compiler; no solver, search, loft, sweep, boolean, mass sum or hidden calculation runs.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeHobble.create` builds two cuffs a strap's length apart with the built-in taut line between them; `hobble.test.ts` checks the cuff separation and equivalence of both call forms, while `AutoMovieArchetype.test.ts` reads the strap line and checks the nonpositive-cannon and too-short-strap refusals.

# src/models/animals/equine/AutoMovieArchetypeLungeWhip.ts#AutoMovieArchetypeLungeWhip.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory draws an empty dimension set through `AutoMovieCoreModelCompiler.draw` and compiles the declared handle and stock parts, grip site and mass through `AutoMovieArchetype.compile`; the model compiler places the parts and computes the geometry and mass.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The helper only returns declaration records and calls the genuine model compiler `draw` and `compile` services; it contains no solver, search, loft, sweep, boolean, mass sum or placement calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeLungeWhip.create` builds the handle and stock as one upright shaft with the grip at the handle's middle surface; `lungeWhip.test.ts` checks the grip frame, joint shaft continuity and repeated construction of the public model.

# src/models/animals/equine/AutoMovieArchetypeEquinePackLoad.ts#AutoMovieArchetypeEquinePackLoad.prepare

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function reads the compiled equid's pad contact and uses `AutoMovieCoreModelCompiler.draw` with bands bounded by that contact's extent to admit the load dimensions, then compiles two declared boxes and their mass through `AutoMovieArchetype.compile`; the model compiler computes placement and mass properties.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers only create band, option and box declaration records; the compiler-owned calls are genuine `AutoMovieCoreModelCompiler.draw` and `AutoMovieArchetype.compile` services, and no size, clearance or placement solver is kept in the family.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeEquinePackLoad.prepare` builds the paired side load boxes from the fitted horse's pad contacts and the stated dimensions and mass; `packLoad.test.ts` checks each box's size, inner face and mass, the refusals for each bad dimension and the refusal on a horse without pack tack.

# src/models/animals/equine/AutoMovieArchetypePony.ts#AutoMovieArchetypePony.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory builds each breed's profile from measured figures and declared bone laws, chooses the breed through `AutoMovieCoreModelCompiler.draw`, and passes only declaration records to the shared equid producer and `AutoMovieArchetype.compile`; the model compiler and shared quadruped base compute the geometry, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Helpers assemble breed profile and option records and call the genuine model compiler `draw`, `derive`, `compile` and fixed-band services; no hidden solver, search, loft, sweep, boolean, mass sum or placement routine remains.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypePony.create` draws a measured pony breed's height and build and declares its bone proportions and tack; `archetypeFamilies.test.ts` exercises its sound default, bands and refusals (currently reporting the recorded tempo band), `equidBones.test.ts` checks the provisional bone laws and refusals, and `domesticAnimalCases.ts` checks its ground contact.

# src/models/animals/equine/AutoMovieArchetypePony.ts#AutoMovieArchetypePony.profile

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function returns a breed profile of horse-body and measured-figure declaration data; the compiler derives the measured bone fractions through `AutoMovieCoreModelCompiler.derive` laws when the profile is compiled, and the model compiler computes all geometry and mass.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The helper returns profile records and uses only the genuine model compiler `derive` service for own-dimension laws; no geometry, placement, volume sum, solver or renamed internal calculation is present.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypePony.profile` returns the breed profile carrying its read figures, archetype name and shared small-pony bone fractions; `AutoMovieArchetypePony.test.ts` checks the shetland figures and verifies another breed carries the same body lengths and bands.
