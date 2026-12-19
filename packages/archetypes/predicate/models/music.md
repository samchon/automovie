# src/models/music/AutoMovieArchetypeBugle.ts#AutoMovieArchetypeBugle.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeBugle.create` only returns `createBugleArchetype(params, seed)`; the producer path declares the bugle family's dimensions, parts, connections, sites, physics and own formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeBugle.create` reaches only `createBugleArchetype` and its declaration/data helpers plus genuine model-compiler services; no renamed or moved calculation appears on that path.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeBugle.create` builds a valveless bugle that lies on its side on the bell's rim. `pocketCases.ts` case "pocket-bugle" checks that, with no parameters, the bugle rests at height zero and its extent along y equals its `bell` dimension. `AutoMovieArchetypeInstrument.test.ts` checks that `AutoMovieArchetypeInstrument.create({ kind: "bugle" })` builds the same body from seeds 1 and 7.

# src/models/music/AutoMovieArchetypeGuitar.ts#AutoMovieArchetypeGuitar.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeGuitar.create` forwards directly to `createGuitarArchetype(params, seed)`; that producer declares the guitar family's dimensions, parts, repeats, connections, sites, physics and own formulas, including the fret repeat course, for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeGuitar.create` has no body work beyond `createGuitarArchetype(params, seed)`; every helper on its producer route is declaration data or a genuine model-compiler service, never a hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeGuitar.create` builds a fretted guitar whose string and fret contacts follow its scale. `instrumentCases.ts` case "instrument-guitar" checks that the guitar weighs its mass dimension, that an outer string is the scale long plus its slant and leans from the neck's line by under a degree, and that the high string lies on the -Z edge. It also checks that the twelfth fret's contact lies the equal-temperament distance below the first, and that each fret's contact lies midway between that fret and the one before it.

# src/models/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeInstrument.create` delegates to `createInstrumentArchetype(params, seed)`, whose dispatch selects the named instrument producer and lets that family declaration and the model compiler produce the model or findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeInstrument.create`, the path through `createInstrumentArchetype(params, seed)` contains only kind dispatch, instrument declaration helpers and model-compiler services; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeInstrument.create` selects the instrument family by `kind`. `AutoMovieArchetypeInstrument.test.ts` checks that the piano, guitar, violin, side drum and bugle, at seeds 1 and 7, each build the same measured body as their own family. It also checks that every kind's banded dimension at twice its maximum is refused with a finding that names it, that every kind weighs the mass it drew and draws the same dimensions again from the same seed, that a guitar keeps an author's scale, and that a guitar given the piano's key height is refused with a finding naming `keyHeight`. `instrumentCases.ts` case "instrument-dispatch-violin" checks that the selected violin weighs its mass dimension and its first and fourth strings lie apart across the neck.

# src/models/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.createCymbal

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeInstrument.createCymbal` evaluates `createCymbalImplementation(params)`; that producer declares the fixed cymbal plate, bell, mast, leg repeat, sites and physics and calls the model compiler to compute the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeInstrument.createCymbal`, the `createCymbalImplementation(params)` route reaches only the cymbal declaration data and genuine model-compiler services; no helper renames or hides an old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeInstrument.createCymbal` builds the fixed 16-inch crash cymbal on a tripod stand, taking only a scene ID. `AutoMovieArchetypeInstrument.test.ts` checks that the plate spans 16 in and rests on the mast's top of a stand on the floor, its height being a scenic setting no source states, and carries the given id "crash". It also checks that the rim's edge contact lies 8 in out along -Z and that the bell sits centred and higher, both facing up, and that the shared model laws hold. `instrumentCases.ts` case "instrument-cymbal" checks the same plate, stand, edge and bell from its readings.

# src/models/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.createDrumstick

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeInstrument.createDrumstick` only returns `createDrumstickImplementation(params)`; the producer declares the fixed drumstick dimensions, shaft, neck, bead, sites and physics for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeInstrument.createDrumstick` reaches only `createDrumstickImplementation(params)` and its declaration data plus genuine model-compiler services; no moved or hidden calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeInstrument.createDrumstick` builds the fixed 5A wooden drumstick along +Y from its butt, taking only a scene ID. `AutoMovieArchetypeInstrument.test.ts` checks a 16-inch length starting at the origin, a 0.565 in shaft and a 50 g mass. It also checks that the face contact sits at the bead's +Z extreme, that the grip shares the face's z, and that the shared model laws hold. `instrumentCases.ts` case "instrument-drumstick" checks the length from the butt and the bead's face looking out along +Z.

# src/models/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.createViolinBow

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeInstrument.createViolinBow` forwards directly to `createViolinBowImplementation(params)`; that producer declares the fixed bow stick, frog, head, ribbon, sites and physics for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeInstrument.createViolinBow` has no body work beyond `createViolinBowImplementation(params)`; the producer path consists of declaration and cited data helpers plus genuine model-compiler services, with no hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeInstrument.createViolinBow` builds the fixed full-size violin bow along +X, taking only a scene ID. `AutoMovieArchetypeInstrument.test.ts` checks a 0.745 m length, a 0.649 m hair ribbon and a 61 g mass. It also checks that the `hairFrog` and `hairTip` contacts sit at the ribbon's two ends facing down, that the grip lies within 0.1 m of the frog, and that the shared model laws hold. `instrumentCases.ts` case "instrument-violin-bow" checks the same length, mass and downward hair contacts from its readings.

# src/models/music/AutoMovieArchetypeMicrophone.ts#AutoMovieArchetypeMicrophone.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeMicrophone.create` delegates to `createMicrophoneArchetype(params, seed)`, leaving the microphone family's dimension choices, parts, connections, joints, sites, physics and own formulas to the producer and model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeMicrophone.create`, the path through `createMicrophoneArchetype(params, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeMicrophone.create` builds a microphone of the chosen kind. `swungCases.ts` case "swung-handheld-microphone" builds the `handheld` kind and checks that the singing tip lies one microphone length from the tail. `AutoMovieArchetypeMicrophone.test.ts` checks that the handheld lies on the floor at its head and tail diameters, its handle and grille together one length long, and that the grip sits at the handle's middle, as long as the handle and as wide; that the boom stand stands on three legs on the floor, one straight back from the boom and the front two mirrored, each foot on the spread's circle; and that the height slider raises the upper tube, the boom and the clip from the lowest height to the highest while the lower tube stays, the clip on the boom's end. It sweeps 200 seeds and checks that the handheld's measured length, head, tail and weight and the stand's measured lowest and highest clip height, boom reach and weight cover their stated `BANDS`, and that a handheld length beyond its band is refused naming it. `archetypeFamilies.test.ts` checks that each banded dimension at its band's extremes builds and outside its band is refused.

# src/models/music/AutoMovieArchetypeSideDrum.ts#AutoMovieArchetypeSideDrum.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeSideDrum.create` evaluates `createSideDrumArchetype(params, seed)`; its producer supplies the side-drum declaration and the model compiler computes geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeSideDrum.create`, the `createSideDrumArchetype(params, seed)` delegation leads only to family declaration data and genuine model-compiler services; no helper renames or hides an old family calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeSideDrum.create` builds a side drum whose batter head is struck from above. `instrumentCases.ts` case "instrument-side-drum" checks that the drum weighs its mass dimension and that the batter head's face looks up. `AutoMovieArchetypeInstrument.test.ts` checks that `AutoMovieArchetypeInstrument.create({ kind: "sideDrum" })` builds the same body from seeds 1 and 7.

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

The `AutoMovieArchetypeViolin.create` builds a four-string violin strung over its neck. `instrumentCases.ts` case "instrument-violin" checks that the violin weighs its mass dimension, that an outer string is the scale long plus its slant, and that the first and fourth strings lie apart across the neck.

# src/models/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.IProducers.uprightPiano

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeInstrument.IProducers.uprightPiano` is a type-only callable signature for the piano producer; the runtime `PRODUCERS` binding returns `AutoMovieArchetypeUprightPiano.create`, which delegates the declared piano to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeInstrument.IProducers.uprightPiano` signature contains no function body, and its runtime binding points directly at `AutoMovieArchetypeUprightPiano.create`; no calculation is hidden in this interface member.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeInstrument.IProducers.uprightPiano` names `AutoMovieArchetypeUprightPiano.create` as the upright piano's producer. `AutoMovieArchetypeInstrument.test.ts` checks that `AutoMovieArchetypeInstrument.create({ kind: "uprightPiano" })` builds the same body as that producer from seeds 1 and 7, and refuses each piano band at twice its maximum. `AutoMovieArchetypeUprightPiano.test.ts` checks the producer's 88 key sites from bass at -X to treble at +X.

# src/models/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.IProducers.guitar

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeInstrument.IProducers.guitar` types the guitar producer callback, and the runtime `PRODUCERS` entry returns `AutoMovieArchetypeGuitar.create`, which supplies the guitar declaration to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeInstrument.IProducers.guitar` member has no implementation body; its `PRODUCERS` getter only returns `AutoMovieArchetypeGuitar.create`, so no calculation path exists in the signature.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeInstrument.IProducers.guitar` names `AutoMovieArchetypeGuitar.create` as the guitar's producer. `AutoMovieArchetypeInstrument.test.ts` checks that `AutoMovieArchetypeInstrument.create({ kind: "guitar" })` builds the same body as that producer from seeds 1 and 7. `instrumentCases.ts` case "instrument-guitar" checks the producer's equal-temperament fret contacts.

# src/models/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.IProducers.violin

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeInstrument.IProducers.violin` interface member declares the violin factory signature, while the runtime `PRODUCERS` getter returns `AutoMovieArchetypeViolin.create` and leaves compilation to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeInstrument.IProducers.violin` member is callable type metadata only; its runtime value comes from `AutoMovieArchetypeViolin.create`, and no body or hidden calculation belongs to this signature.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeInstrument.IProducers.violin` names `AutoMovieArchetypeViolin.create` as the violin's producer. `AutoMovieArchetypeInstrument.test.ts` checks that `AutoMovieArchetypeInstrument.create({ kind: "violin" })` builds the same body as that producer from seeds 1 and 7. `instrumentCases.ts` case "instrument-dispatch-violin" checks the selected violin's mass and string spread.

# src/models/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.IProducers.sideDrum

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeInstrument.IProducers.sideDrum` states the side-drum producer type; at runtime `PRODUCERS.sideDrum` returns `AutoMovieArchetypeSideDrum.create`, whose family declaration the model compiler resolves.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeInstrument.IProducers.sideDrum` declaration adds only an interface signature and resolves to `AutoMovieArchetypeSideDrum.create`; it contains no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeInstrument.IProducers.sideDrum` names `AutoMovieArchetypeSideDrum.create` as the side drum's producer. `AutoMovieArchetypeInstrument.test.ts` checks that the selector's `sideDrum` kind builds the same body as that producer from seeds 1 and 7 and refuses each side-drum band at twice its maximum. `instrumentCases.ts` case "instrument-side-drum" checks the producer's upward batter head.

# src/models/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.IProducers.bugle

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeInstrument.IProducers.bugle` is the type of the bugle producer callback and its runtime `PRODUCERS` binding is `AutoMovieArchetypeBugle.create`, which delegates the bugle declaration and model to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeInstrument.IProducers.bugle` member has no body, and its runtime getter returns `AutoMovieArchetypeBugle.create` directly; no calculation or helper body is hidden in its declaration.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeInstrument.IProducers.bugle` names `AutoMovieArchetypeBugle.create` as the bugle's producer. `AutoMovieArchetypeInstrument.test.ts` checks that the selector's `bugle` kind builds the same body as that producer from seeds 1 and 7 and refuses each bugle band at twice its maximum. `pocketCases.ts` case "pocket-bugle" checks the producer's bugle resting on its bell's rim.