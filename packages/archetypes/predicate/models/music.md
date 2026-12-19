# src/models/music/AutoMovieArchetypeBugle.ts#AutoMovieArchetypeBugle.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeBugle.create` only returns `createBugleArchetype(params, seed)`; the producer path declares the bugle family's dimensions, parts, connections, sites, physics and own formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeBugle.create` reaches only `createBugleArchetype` and its declaration/data helpers plus genuine model-compiler services; no renamed or moved calculation appears on that path.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeBugle.create` builds the family's declared model through the public model compiler and returns independent findings for out-of-contract inputs; `pocketCases.ts` case "pocket-bugle" checks its feature promises; `archetypeFamilies.test.ts` checks the `AutoMovieArchetypeInstrument` family entries' default builds, band extrema and out-of-band refusals; the common case checker verifies each built model's closed surfaces, mass, joint limits and sites.

# src/models/music/AutoMovieArchetypeGuitar.ts#AutoMovieArchetypeGuitar.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeGuitar.create` forwards directly to `createGuitarArchetype(params, seed)`; that producer declares the guitar family's dimensions, parts, repeats, connections, sites, physics and own formulas, including the fret repeat course, for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeGuitar.create` has no body work beyond `createGuitarArchetype(params, seed)`; every helper on its producer route is declaration data or a genuine model-compiler service, never a hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeGuitar.create` builds the family's declared model through the public model compiler and returns independent findings for out-of-contract inputs; `instrumentCases.ts` case "instrument-guitar" checks its feature promises; `archetypeFamilies.test.ts` checks the `AutoMovieArchetypeInstrument` family entries' default builds, band extrema and out-of-band refusals; the common case checker verifies each built model's closed surfaces, mass, joint limits and sites.

# src/models/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeInstrument.create` delegates to `createInstrumentArchetype(params, seed)`, whose dispatch selects the named instrument producer and lets that family declaration and the model compiler produce the model or findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeInstrument.create`, the path through `createInstrumentArchetype(params, seed)` contains only kind dispatch, instrument declaration helpers and model-compiler services; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeInstrument.create` replays the selected instrument kind through its canonical producer and returns the admitted model or independent authored input findings; `instrumentCases.ts` case "instrument-dispatch-violin" checks the violin kind's mass and string spread, `archetypeFamilies.test.ts` checks its default builds, band extrema and out-of-band refusals, and the common case checker verifies each built model's closed surfaces, mass, joint limits and sites.

# src/models/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.createCymbal

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeInstrument.createCymbal` evaluates `createCymbalImplementation(params)`; that producer declares the fixed cymbal plate, bell, mast, leg repeat, sites and physics and calls the model compiler to compute the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeInstrument.createCymbal`, the `createCymbalImplementation(params)` route reaches only the cymbal declaration data and genuine model-compiler services; no helper renames or hides an old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeInstrument.createCymbal` builds the fixed 16-inch crash cymbal on a straight tripod stand with its scene ID option; `instrumentCases.ts` case "instrument-cymbal" checks the stand rests on the floor, the plate diameter and 0.85 m top height, the upward rim edge and the raised bell, and the common case checker verifies the model's closed surfaces, mass, joint limits and sites.

# src/models/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.createDrumstick

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeInstrument.createDrumstick` only returns `createDrumstickImplementation(params)`; the producer declares the fixed drumstick dimensions, shaft, neck, bead, sites and physics for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeInstrument.createDrumstick` reaches only `createDrumstickImplementation(params)` and its declaration data plus genuine model-compiler services; no moved or hidden calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeInstrument.createDrumstick` builds the fixed 5A wooden drumstick along +Y from its butt with its scene ID option; `instrumentCases.ts` case "instrument-drumstick" checks its 16-inch length, butt at the origin, grip and bead face, and the common case checker verifies the model's closed surfaces, mass, joint limits and sites.

# src/models/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.createViolinBow

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeInstrument.createViolinBow` forwards directly to `createViolinBowImplementation(params)`; that producer declares the fixed bow stick, frog, head, ribbon, sites and physics for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeInstrument.createViolinBow` has no body work beyond `createViolinBowImplementation(params)`; the producer path consists of declaration and cited data helpers plus genuine model-compiler services, with no hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeInstrument.createViolinBow` builds the fixed full-size violin bow along +X with its scene ID option and hair bottom contacts; `instrumentCases.ts` case "instrument-violin-bow" checks its 745 mm length, 61 g mass and downward hair contacts, and the common case checker verifies the model's closed surfaces, mass, joint limits and sites.

# src/models/music/AutoMovieArchetypeMicrophone.ts#AutoMovieArchetypeMicrophone.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeMicrophone.create` delegates to `createMicrophoneArchetype(params, seed)`, leaving the microphone family's dimension choices, parts, connections, joints, sites, physics and own formulas to the producer and model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeMicrophone.create`, the path through `createMicrophoneArchetype(params, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeMicrophone.create` builds the family's declared model through the public model compiler and returns independent findings for out-of-contract inputs; `swungCases.ts` case "swung-handheld-microphone" checks its feature promises; `archetypeFamilies.test.ts` checks its default builds, band extrema and out-of-band refusals; the common case checker verifies each built model's closed surfaces, mass, joint limits and sites.

# src/models/music/AutoMovieArchetypeSideDrum.ts#AutoMovieArchetypeSideDrum.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeSideDrum.create` evaluates `createSideDrumArchetype(params, seed)`; its producer supplies the side-drum declaration and the model compiler computes geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeSideDrum.create`, the `createSideDrumArchetype(params, seed)` delegation leads only to family declaration data and genuine model-compiler services; no helper renames or hides an old family calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeSideDrum.create` builds the family's declared model through the public model compiler and returns independent findings for out-of-contract inputs; `instrumentCases.ts` case "instrument-side-drum" checks its feature promises; `archetypeFamilies.test.ts` checks the `AutoMovieArchetypeInstrument` family entries' default builds, band extrema and out-of-band refusals; the common case checker verifies each built model's closed surfaces, mass, joint limits and sites.

# src/models/music/AutoMovieArchetypeUprightPiano.ts#AutoMovieArchetypeUprightPiano.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeUprightPiano.create` only returns `createUprightPianoArchetype(params, seed)`; the producer path declares the piano family's dimensions, parts, repeats, connections, joints, sites, physics and own formulas, while the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeUprightPiano.create` reaches only `createUprightPianoArchetype` and its declaration/data helpers plus genuine model-compiler services; no moved or hidden calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeUprightPiano.create` builds the upright piano with its 88 key sites from bass at -X through treble at +X, placing each white key one seventh of the octave apart and each black key midway between its white neighbours above and nearer the case; `AutoMovieArchetypeUprightPiano.test.ts` checks that spacing, black-key placement and order across both octave and seed options.

# src/models/music/AutoMovieArchetypeViolin.ts#AutoMovieArchetypeViolin.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeViolin.create` forwards directly to `createViolinArchetype(params, seed)`; that producer declares the violin family's dimensions, parts, connections, repeats, sites, physics and own formulas for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeViolin.create` has no body work beyond `createViolinArchetype(params, seed)`; the producer path consists of declaration and cited data helpers plus genuine model-compiler services, with no hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeViolin.create` builds the family's declared model through the public model compiler and returns independent findings for out-of-contract inputs; `instrumentCases.ts` case "instrument-violin" checks its feature promises; `archetypeFamilies.test.ts` checks the `AutoMovieArchetypeInstrument` family entries' default builds, band extrema and out-of-band refusals; the common case checker verifies each built model's closed surfaces, mass, joint limits and sites.

# src/models/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.IProducers.uprightPiano

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeInstrument.IProducers.uprightPiano` is a type-only callable signature for the piano producer; the runtime `PRODUCERS` binding returns `AutoMovieArchetypeUprightPiano.create`, which delegates the declared piano to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeInstrument.IProducers.uprightPiano` signature contains no function body, and its runtime binding points directly at `AutoMovieArchetypeUprightPiano.create`; no calculation is hidden in this interface member.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeInstrument.IProducers.uprightPiano` types the `uprightPiano` producer selector and resolves at run time to `AutoMovieArchetypeUprightPiano.create`, which builds the family's declared model through the public model compiler and returns independent findings for out-of-contract inputs; the public SDK test `AutoMovieArchetypeUprightPiano.test.ts` exercises its public behavior; `archetypeFamilies.test.ts` checks the `AutoMovieArchetypeInstrument` family entries' default builds, band extrema and out-of-band refusals.

# src/models/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.IProducers.guitar

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeInstrument.IProducers.guitar` types the guitar producer callback, and the runtime `PRODUCERS` entry returns `AutoMovieArchetypeGuitar.create`, which supplies the guitar declaration to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeInstrument.IProducers.guitar` member has no implementation body; its `PRODUCERS` getter only returns `AutoMovieArchetypeGuitar.create`, so no calculation path exists in the signature.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeInstrument.IProducers.guitar` types the `guitar` producer selector and resolves at run time to `AutoMovieArchetypeGuitar.create`, which builds the family's declared model through the public model compiler and returns independent findings for out-of-contract inputs; `instrumentCases.ts` case "instrument-guitar" checks its feature promises; `archetypeFamilies.test.ts` checks the `AutoMovieArchetypeInstrument` family entries' default builds, band extrema and out-of-band refusals; the common case checker verifies each built model's closed surfaces, mass, joint limits and sites.

# src/models/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.IProducers.violin

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeInstrument.IProducers.violin` interface member declares the violin factory signature, while the runtime `PRODUCERS` getter returns `AutoMovieArchetypeViolin.create` and leaves compilation to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeInstrument.IProducers.violin` member is callable type metadata only; its runtime value comes from `AutoMovieArchetypeViolin.create`, and no body or hidden calculation belongs to this signature.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeInstrument.IProducers.violin` types the `violin` producer selector and resolves at run time to `AutoMovieArchetypeViolin.create`, which builds the family's declared model through the public model compiler and returns independent findings for out-of-contract inputs; `instrumentCases.ts` case "instrument-violin" checks its feature promises; `archetypeFamilies.test.ts` checks the `AutoMovieArchetypeInstrument` family entries' default builds, band extrema and out-of-band refusals; the common case checker verifies each built model's closed surfaces, mass, joint limits and sites.

# src/models/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.IProducers.sideDrum

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeInstrument.IProducers.sideDrum` states the side-drum producer type; at runtime `PRODUCERS.sideDrum` returns `AutoMovieArchetypeSideDrum.create`, whose family declaration the model compiler resolves.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeInstrument.IProducers.sideDrum` declaration adds only an interface signature and resolves to `AutoMovieArchetypeSideDrum.create`; it contains no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeInstrument.IProducers.sideDrum` types the `sideDrum` producer selector and resolves at run time to `AutoMovieArchetypeSideDrum.create`, which builds the family's declared model through the public model compiler and returns independent findings for out-of-contract inputs; `instrumentCases.ts` case "instrument-side-drum" checks its feature promises; `archetypeFamilies.test.ts` checks the `AutoMovieArchetypeInstrument` family entries' default builds, band extrema and out-of-band refusals; the common case checker verifies each built model's closed surfaces, mass, joint limits and sites.

# src/models/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.IProducers.bugle

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeInstrument.IProducers.bugle` is the type of the bugle producer callback and its runtime `PRODUCERS` binding is `AutoMovieArchetypeBugle.create`, which delegates the bugle declaration and model to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeInstrument.IProducers.bugle` member has no body, and its runtime getter returns `AutoMovieArchetypeBugle.create` directly; no calculation or helper body is hidden in its declaration.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeInstrument.IProducers.bugle` types the `bugle` producer selector and resolves at run time to `AutoMovieArchetypeBugle.create`, which builds the family's declared model through the public model compiler and returns independent findings for out-of-contract inputs; `pocketCases.ts` case "pocket-bugle" checks its feature promises; `archetypeFamilies.test.ts` checks the `AutoMovieArchetypeInstrument` family entries' default builds, band extrema and out-of-band refusals; the common case checker verifies each built model's closed surfaces, mass, joint limits and sites.