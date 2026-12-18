# src/models/vehicles/water/AutoMovieArchetypeBoat.ts#AutoMovieArchetypeBoat.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory draws the boat's kind, read hull, layup and dimensions through `AutoMovieCoreModelCompiler.draw` and compiles only declared hull panels, boards, thwart, oar, joint, site, line, material and mass records through `AutoMovieArchetype.compile`; the model compiler computes the placed geometry, mass and contacts, with oar lengths evaluated by own-dimension `derive` laws.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble band, model option and declaration rows from the catalogue and drawn dimensions; compiler-owned calls are genuine model compiler `draw`, `derive` and `compile` services, with no hidden solver, search, loft, sweep, boolean, mass sum or placement routine.

# src/models/vehicles/water/AutoMovieArchetypeBoat.ts#AutoMovieArchetypeBoat.vehicle

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The model compiler has already placed the boat's oarlocks, oar frames and blade sites; this reader reports the finished hull's waterline samples and, for a rowboat, the oar pivots, handles and blade extents from compiled affordance frames, adding no geometry.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers only read compiled affordance frames and declared dimensions and shape the vehicle sheet; they hold no hidden solver, search, loft, sweep, boolean, mass sum or placement routine.

# src/models/vehicles/water/AutoMovieArchetypeCanoe.ts#AutoMovieArchetypeCanoe.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory selects the canoe kind and draws hull, layup and dimensions through `AutoMovieCoreModelCompiler.draw` and `AutoMovieArchetype.compile`; only declared hull panels, boards, thwarts, sites, materials and mass are passed to the model compiler, which computes the placed geometry, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble band, model option and declaration rows; compiler-owned calls are genuine model compiler `draw` and `compile` services, with no hidden solver, search, loft, sweep, boolean, mass sum or placement routine.

# src/models/vehicles/water/AutoMovieArchetypeCanoePaddle.ts#AutoMovieArchetypeCanoePaddle.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory draws the paddle dimensions through `AutoMovieCoreModelCompiler.draw` and compiles only declared shaft, top-grip, blade-loft, site and mass records through `AutoMovieArchetype.compile`; the model compiler computes the placed geometry, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble declaration rows from the drawn dimensions and fixed stock data; compiler-owned calls are genuine model compiler `draw` and `compile` services, with no hidden solver, search, boolean, mass sum or placement routine.

# src/models/vehicles/water/AutoMovieArchetypeDeck.ts#AutoMovieArchetypeDeck.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory admits the site length and beam with `AutoMovieCoreModelCompiler.fits`, draws the drawing dimensions through `AutoMovieCoreModelCompiler.draw`, and compiles only declared plate, stanchion, rail, repeat, site and material records through `AutoMovieArchetype.compile`; the model compiler computes the placed geometry, repeat counts, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble band and declaration records; compiler-owned calls are genuine model compiler `fits`, `draw`, `derive` and `compile` services, with no hidden solver, search, boolean, mass sum or placement routine.

# src/models/vehicles/water/AutoMovieArchetypeDinghy.ts#AutoMovieArchetypeDinghy.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory draws the dinghy dimensions through `AutoMovieCoreModelCompiler.draw` and compiles only declared hull-loft, transom, stem, cockpit, spar, sail, joint, site, line, material and mass records through `AutoMovieArchetype.compile`; the model compiler computes the placed geometry, mass and contacts, with boom and luff evaluated by own-dimension `derive` laws.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble declaration rows and own-dimension law data from the drawn dimensions; compiler-owned calls are genuine model compiler `draw`, `derive` and `compile` services, with no hidden solver, search, boolean, mass sum or placement routine.

# src/models/vehicles/water/AutoMovieArchetypeDoubleScull.ts#AutoMovieArchetypeDoubleScull.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory draws the shell dimensions through `AutoMovieCoreModelCompiler.draw` and compiles only declared hull-loft, deck, seat, rail, footplate, scull, joint, site, material and mass records through `AutoMovieArchetype.compile`; the model compiler computes the placed geometry, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble declaration rows from the drawn dimensions and staged station data; compiler-owned calls are genuine model compiler `draw` and `compile` services, with no hidden solver, search, boolean, mass sum or placement routine.

# src/models/vehicles/water/AutoMovieArchetypeDoubleScull.ts#AutoMovieArchetypeDoubleScull.vehicle

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The model compiler has already placed the shell's slides, scull frames and blade sites; this reader reports the finished hull's waterline samples and each station's slide, oar pivots, handles and blade extents from compiled affordance frames, adding no geometry.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers only read compiled affordance frames and declared dimensions and shape the vehicle sheet; they hold no hidden solver, search, loft, sweep, boolean, mass sum or placement routine.

# src/models/vehicles/water/AutoMovieArchetypeKayak.ts#AutoMovieArchetypeKayak.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory draws the kayak dimensions through `AutoMovieCoreModelCompiler.draw` and compiles only declared hull-loft, deck-loft, coaming-path, seat, footplate, connection, site, material and mass records through `AutoMovieArchetype.compile`; the model compiler computes the placed geometry, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble declaration rows from the drawn dimensions and fixed Pungo 120 station data; compiler-owned calls are genuine model compiler `draw` and `compile` services, with no hidden solver, search, boolean, mass sum or placement routine.

# src/models/vehicles/water/AutoMovieArchetypeKayakPaddle.ts#AutoMovieArchetypeKayakPaddle.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory draws the paddle dimensions through `AutoMovieCoreModelCompiler.draw` and compiles only declared shaft, blade-loft, site and mass records through `AutoMovieArchetype.compile`; the model compiler computes the placed geometry, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble declaration rows from the drawn dimensions and fixed stock data; compiler-owned calls are genuine model compiler `draw` and `compile` services, with no hidden solver, search, boolean, mass sum or placement routine.

# src/models/vehicles/water/AutoMovieArchetypePullingBoat.ts#AutoMovieArchetypePullingBoat.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory selects the launch kind and draws hull and dimensions through `AutoMovieCoreModelCompiler.draw` and `AutoMovieArchetype.compile`; only declared hull panels, boards, thwarts, sites, materials and mass are passed to the model compiler, which computes the placed geometry, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble band, model option and declaration rows; compiler-owned calls are genuine model compiler `draw` and `compile` services, with no hidden solver, search, loft, sweep, boolean, mass sum or placement routine.

# src/models/vehicles/water/AutoMovieArchetypeRowboat.ts#AutoMovieArchetypeRowboat.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory selects the rowboat kind and draws hull and dimensions through `AutoMovieCoreModelCompiler.draw` and `AutoMovieArchetype.compile`; only declared hull panels, boards, thwarts, oars, joints, sites, lines, materials and mass are passed to the model compiler, which computes the placed geometry, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble band, model option and declaration rows; compiler-owned calls are genuine model compiler `draw`, `derive` and `compile` services, with no hidden solver, search, boolean, mass sum or placement routine.

# src/models/vehicles/water/AutoMovieArchetypeScenicShip.ts#AutoMovieArchetypeScenicShip.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory draws the kind and dimensions through `AutoMovieCoreModelCompiler.draw` with declared profile bands and compiles only declared hull-loft, rail-path, post, fitting, site, material and mass records through `AutoMovieArchetype.compile`; the model compiler computes the placed geometry, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble profile bands and declaration rows from the drawn dimensions and staged profile data; compiler-owned calls are genuine model compiler `draw` and `compile` services, with no hidden solver, search, boolean, mass sum or placement routine.
