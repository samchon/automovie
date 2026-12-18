# src/models/animals/equine/AutoMovieArchetypeEquine.ts#AutoMovieArchetypeEquine.equid

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function passes the supplied profile to the shared equid producer, which chooses dimensions through `AutoMovieCoreModelCompiler.draw` and compiles only declared body, tack, connection, joint, site, material and mass records through `AutoMovieArchetype.compile`. The model compiler and shared quadruped base compute every placed part, mass, joint and contact.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Every helper on the path returns profile, tack or option declaration data; compiler-owned calls are the genuine model compiler draw, compile, derive and fixed-band services, with no hidden solver, search, loft, sweep, boolean, mass sum or placement routine.

# src/models/animals/equine/AutoMovieArchetypeEquine.ts#AutoMovieArchetypeEquine.mass

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The mass relation is declared as an own-dimension law and evaluated by `AutoMovieCoreModelCompiler.derive` from the stated height and girth; the model compiler computes the value, and no geometry or mass integration is computed in the family.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The helper holds a declared law and calls the genuine model compiler `derive` service; it does not sum volumes, solve, search or hide a calculation moved into an internal or compiler folder.

# src/models/animals/equine/AutoMovieArchetypeFoal.ts#AutoMovieArchetypeFoal.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory admits the age range through `AutoMovieCoreModelCompiler.fits`, builds the foal profile from declared growth-law data, and passes the resulting profile to the shared equid producer, which draws dimensions with `AutoMovieCoreModelCompiler.draw` and compiles only declared records through `AutoMovieArchetype.compile`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers only build profile, band, growth and tack data; the age verdict and growth values come from genuine model compiler `fits` and `derive` services, and no loft, sweep, boolean, mass sum, solver or hidden placement runs on the path.

# src/models/animals/equine/AutoMovieArchetypeFoal.ts#AutoMovieArchetypeFoal.growth

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The growth fractions are declared as own-dimension laws from age and the cited birth and weaning values, and `AutoMovieCoreModelCompiler.derive` evaluates them; the family computes no geometry or separate model result.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The helper calls only the genuine model compiler `derive` service with a declared law; it holds no solver, curve fit, search or hidden calculation moved into another folder.

# src/models/animals/equine/AutoMovieArchetypeFoal.ts#AutoMovieArchetypeFoal.profile

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function returns a foal profile made of horse and foal proportion declaration data, with bone fractions scaled by own-dimension laws evaluated through `AutoMovieCoreModelCompiler.derive`; the model compiler builds the geometry and mass when the profile is compiled.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble profile records and apply genuine model compiler `derive` laws only; no geometry, placement, volume sum, solver or renamed internal calculation is present on the call path.

# src/models/animals/equine/AutoMovieArchetypeGroomingBrush.ts#AutoMovieArchetypeGroomingBrush.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory draws the brush's dimensions through `AutoMovieCoreModelCompiler.draw` and passes only declared boxes, connections, sites and mass to `AutoMovieArchetype.compile`; the model compiler computes the placed geometry, mass properties and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The declaration helpers only assemble box, connection and site records; the compiler-owned calls are genuine `AutoMovieCoreModelCompiler.draw` and `AutoMovieArchetype.compile` services, with no hidden loft, sweep, boolean, mass sum, solver or placement computation.

# src/models/animals/equine/AutoMovieArchetypeHalter.ts#AutoMovieArchetypeHalter.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory admits the fitted head length and radius as fixed dimensions through `AutoMovieCoreModelCompiler.draw` and compiles declared strap boxes, connections, sites and mass through `AutoMovieArchetype.compile`; the model compiler places the parts and computes geometry, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers declare the strap sizes and anchor rows using genuine model compiler `draw` and `derive` laws; no hidden solver, search, loft, sweep, boolean, mass sum or placement calculation remains.

# src/models/animals/equine/AutoMovieArchetypeHobble.ts#AutoMovieArchetypeHobble.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory admits the cannon radius and strap length through `AutoMovieCoreModelCompiler.draw` with a declared separation constraint and compiles the two cuff declarations and their line through `AutoMovieArchetype.compile`; the model compiler computes the geometry, placement and mass.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The overloaded entry only selects the argument form, and the helper builds declaration rows and an own-dimension law evaluated by the genuine model compiler; no solver, search, loft, sweep, boolean, mass sum or hidden calculation runs.

# src/models/animals/equine/AutoMovieArchetypeLungeWhip.ts#AutoMovieArchetypeLungeWhip.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory draws an empty dimension set through `AutoMovieCoreModelCompiler.draw` and compiles the declared handle and stock parts, grip site and mass through `AutoMovieArchetype.compile`; the model compiler places the parts and computes the geometry and mass.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The helper only returns declaration records and calls the genuine model compiler `draw` and `compile` services; it contains no solver, search, loft, sweep, boolean, mass sum or placement calculation.

# src/models/animals/equine/AutoMovieArchetypeEquinePackLoad.ts#AutoMovieArchetypeEquinePackLoad.prepare

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function reads the compiled equid's pad contact and uses `AutoMovieCoreModelCompiler.draw` with bands bounded by that contact's extent to admit the load dimensions, then compiles two declared boxes and their mass through `AutoMovieArchetype.compile`; the model compiler computes placement and mass properties.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers only create band, option and box declaration records; the compiler-owned calls are genuine `AutoMovieCoreModelCompiler.draw` and `AutoMovieArchetype.compile` services, and no size, clearance or placement solver is kept in the family.

# src/models/animals/equine/AutoMovieArchetypePony.ts#AutoMovieArchetypePony.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory builds each breed's profile from measured figures and declared bone laws, chooses the breed through `AutoMovieCoreModelCompiler.draw`, and passes only declaration records to the shared equid producer and `AutoMovieArchetype.compile`; the model compiler and shared quadruped base compute the geometry, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Helpers assemble breed profile and option records and call the genuine model compiler `draw`, `derive`, `compile` and fixed-band services; no hidden solver, search, loft, sweep, boolean, mass sum or placement routine remains.

# src/models/animals/equine/AutoMovieArchetypePony.ts#AutoMovieArchetypePony.profile

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function returns a breed profile of horse-body and measured-figure declaration data; the compiler derives the measured bone fractions through `AutoMovieCoreModelCompiler.derive` laws when the profile is compiled, and the model compiler computes all geometry and mass.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The helper returns profile records and uses only the genuine model compiler `derive` service for own-dimension laws; no geometry, placement, volume sum, solver or renamed internal calculation is present.
