# src/models/music/AutoMovieArchetypeBugle.ts#AutoMovieArchetypeBugle.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Factory `AutoMovieArchetypeBugle.create` delegates to `createBugleArchetype(params, seed)`, which returns an `IAutoMovieModelDeclaration` over `INSTRUMENT_BUILD_UNITS` and `INSTRUMENT_OPTIONS` declaring positive `length`, `bell` and `mass` limits, five struts (`run-lower`, `run-upper`, `bend-back`, `bend-front`, `bell`), `grip` and `mouthpiece` sites, and mass physics for the model compiler to resolve.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Helper `createBugleArchetype` uses only direct arithmetic on authored parameters (`bell / 2`, `length / 2`, `tube / 2` and `length / 2 - flare`) and `BUGLE_MARCHING_BRASS`; it invokes no compiler service, solver, placement routine or fallback helper.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The bugle factory `AutoMovieArchetypeBugle.create` declares a valveless bugle resting on its bell rim from authored `length`, `bell`, `mass`, `tube` and `flare`. `AutoMovieArchetypeInstrument.test.ts` compiles it through the model compiler to verify matching selector bodies at seeds 1 and 7, mass equality, seed determinism and refusal of a nonpositive `bell`, while `pocketCases.ts` case "pocket-bugle" checks resting at height zero and y-extent equal to `bell`.

# src/models/music/AutoMovieArchetypeGuitar.ts#AutoMovieArchetypeGuitar.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Factory `AutoMovieArchetypeGuitar.create` forwards to `createGuitarArchetype(params, seed)` and `declareGuitar`, returning an `IAutoMovieModelDeclaration` with `INSTRUMENT_BANDS.guitar` (`scale`, `nut`, `saddle`), positive authored limits, `GUITAR_LAWS` (`type: "octave"` stops for `guitarNeckReach` at fret 14 and `guitarFirstFret` at fret 1 plus derived fingerboard and fret-course arithmetic), parts, string and octave-repeated fret sites, and physics.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The guitar declaration path consists solely of `createGuitarArchetype`, `declareGuitar`, `declareStrings`, `GUITAR_LAWS` and cited Martin D-28 constants; equal-tempered stop distances, fingerboard interpolation, ray-cast fret lengths and string frames are left to the model compiler.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The guitar factory `AutoMovieArchetypeGuitar.create` declares a steel-string guitar whose strings and 20 equal-tempered fret contacts follow its scale. `instrumentCases.ts` case "instrument-guitar" checks resolved mass, outer-string length and slant under one degree, `string1` to `string6` spread, `fret12` to `fret1` distance and all 20 midpoint fret contacts; `AutoMovieArchetypeInstrument.test.ts` checks selector parity at seeds 1 and 7, banded refusals, author `scale` overrides, cross-kind `keyHeight` refusal and refusal of supplied `guitarNeckReach`.

# src/models/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Factory `AutoMovieArchetypeInstrument.create` delegates to `createInstrumentArchetype(params, seed)`, which switches on `params.kind` and returns the selected producer's `IAutoMovieModelDeclaration` from `INSTRUMENT_PRODUCERS` without compiling geometry or evaluating laws itself.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The dispatch through `createInstrumentArchetype` and `INSTRUMENT_PRODUCERS` routes directly to the five family declaration builders over shared `INSTRUMENT_BUILD_UNITS` and `INSTRUMENT_OPTIONS`; no solver, admission check or derived measurement sits in the selector path.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The instrument selector `AutoMovieArchetypeInstrument.create` selects the instrument declaration by `kind`. `AutoMovieArchetypeInstrument.test.ts` verifies that all five kinds match their own producers at seeds 1 and 7, refuse banded dimensions of `guitar`, `violin` and `sideDrum` at twice maximum, refuse nonpositive limits on `uprightPiano` and `bugle`, refuse supplied `guitarNeckReach` on active and inactive kinds, preserve resolved mass, seed determinism and author `scale`, and refuse `keyHeight` on `guitar`; `instrumentCases.ts` case "instrument-dispatch-violin" checks the selected violin's mass and string spread.

# src/models/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.createCymbal

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Factory `AutoMovieArchetypeInstrument.createCymbal` forwards to `createCymbalImplementation(params)` and returns an `IAutoMovieModelDeclaration<"edge" | "bell", never>` declaring the 16-inch Zildjian crash plate, authored bell, mast, circularly repeated three-leg stand, `edge` and `bell` surface sites, and authored mass.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Helper `createCymbalImplementation` assembles only plain declaration nodes from authored `ICreateCymbalParams` and the cited 8-inch plate radius; the compiler resolves leg repetition, placement, mass properties and contact frames.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The cymbal factory `AutoMovieArchetypeInstrument.createCymbal` declares a 16-inch crash cymbal on an authored tripod stand. `AutoMovieArchetypeInstrument.test.ts` compiles it with `CYMBAL_INPUTS` and checks the 16-inch plate span, plate-on-mast contact, floor contact, scene id "crash", `edge` at -8 in along Z, centered higher `bell`, upward axes and `inspectArchetypeModel` shared laws; `instrumentCases.ts` case "instrument-cymbal" verifies the same plate, stand, edge and bell geometry.

# src/models/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.createDrumstick

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Factory `AutoMovieArchetypeInstrument.createDrumstick` forwards to `createDrumstickImplementation(params)` and returns an `IAutoMovieModelDeclaration<"grip" | "face", never>` declaring the cited 16-inch Vic Firth 5A shaft, authored tapered neck and bead, bead-tip connection, `grip` and `face` sites, and authored mass.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Helper `createDrumstickImplementation` applies only direct authored-parameter scaling (`diameter / 2`, `shaftFraction * length` and `(diameter / 2) * neckRatio`) to build declaration records, leaving assembly, inertia and contact resolution to the compiler.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The drumstick factory `AutoMovieArchetypeInstrument.createDrumstick` declares a 5A wooden drumstick along +Y from its butt with authored shoulder, bead, grip and mass. `AutoMovieArchetypeInstrument.test.ts` checks the 16-inch extent from zero, 0.565-inch shaft, 50 g mass, `face` at the bead's +Z extreme, `grip` sharing `z` behind `face` and `inspectArchetypeModel` shared laws; `instrumentCases.ts` case "instrument-drumstick" checks length from the butt and the +Z bead face.

# src/models/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.createViolinBow

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Factory `AutoMovieArchetypeInstrument.createViolinBow` forwards to `createViolinBowImplementation(params)` and returns an `IAutoMovieModelDeclaration<"grip" | "hairFrog" | "hairTip", never>` declaring the cited James Tubbs 10.31 stick length, hair length, head height and 61 g mass alongside authored frog, tip, grip and ribbon sections, connections and sites.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Helper `createViolinBowImplementation` constructs only declaration records using direct differences and sums (`overall - hair`, `head - radius`, `frog + grip / 2`, `2 * radius`); no geometric solver, placement calculation or mass helper appears on the path.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The bow factory `AutoMovieArchetypeInstrument.createViolinBow` declares a full-size violin bow along +X with authored stick, frog, grip and ribbon dimensions. `AutoMovieArchetypeInstrument.test.ts` verifies the 0.745 m length, 0.649 m hair ribbon, 61 g mass, downward `hairFrog` and `hairTip` sites at the ribbon ends, `grip` within 0.1 m of the frog and `inspectArchetypeModel` shared laws; `instrumentCases.ts` case "instrument-violin-bow" checks the length, mass and downward hair contact.

# src/models/music/AutoMovieArchetypeMicrophone.ts#AutoMovieArchetypeMicrophone.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Factory `AutoMovieArchetypeMicrophone.create` delegates to `createMicrophoneArchetype(params, seed)`, which builds the draw over `MICROPHONE_UNITS` and `MICROPHONE_BANDS` and returns the `IAutoMovieModelDeclaration` from `declareHandheldMicrophone` or `declareMicrophoneStand`, including the boom stand's telescoping slider joint and `2 * minHeight - maxHeight >= 2 * overlap` clearance constraint.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Helpers `createMicrophoneArchetype`, `declareHandheldMicrophone` and `declareMicrophoneStand` hold only authored data, direct arithmetic (`head / 2`, `tail / 2`, `length - head`, `maxHeight - minHeight`, `minHeight - overlap`) and SDK declaration nodes; constraint feasibility, tripod repetition and slider poses belong to the model compiler.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The microphone factory `AutoMovieArchetypeMicrophone.create` declares either a handheld vocal microphone or a tripod boom stand with authored `IStand` tube, leg, hub, overlap and clip sizes. `AutoMovieArchetypeMicrophone.test.ts` sweeps 200 seeds over handheld and boom-stand bands, checks handheld floor contact, extents, grip size and out-of-band `length` refusal, checks boom-stand three-leg spread, slider travel keeping `upper-tube` above ground and engaged in `lower-tube`, and refusal of an overlap violating the retracted-tube constraint; `swungCases.ts` case "swung-handheld-microphone" checks singing-tip distance from the tail.

# src/models/music/AutoMovieArchetypeSideDrum.ts#AutoMovieArchetypeSideDrum.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Factory `AutoMovieArchetypeSideDrum.create` delegates to `createSideDrumArchetype(params, seed)`, returning an `IAutoMovieModelDeclaration` over `INSTRUMENT_BUILD_UNITS` and `INSTRUMENT_BANDS.sideDrum` (`diameter`, `depth`, `mass` from `INSTRUMENT_SONOR_SOURCE`) with its `shell` strut, `head` surface, `sling` hook and mass physics.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Helper `createSideDrumArchetype` states only the `diameter / 2` radius expression and plain declaration objects for the shell and its two contact sites; no compilation, geometry evaluation or hidden helper exists in the declaration path.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The drum factory `AutoMovieArchetypeSideDrum.create` declares a side drum whose upward batter head sits atop its cylindrical shell. `instrumentCases.ts` case "instrument-side-drum" checks resolved mass and upward `head` orientation; `AutoMovieArchetypeInstrument.test.ts` checks selector parity at seeds 1 and 7, mass equality, seed determinism and out-of-band refusals for `diameter`, `depth` and `mass`.

# src/models/music/AutoMovieArchetypeUprightPiano.ts#AutoMovieArchetypeUprightPiano.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Factory `AutoMovieArchetypeUprightPiano.create` forwards to `createUprightPianoArchetype(params, seed)` and `declareUprightPiano`, returning an `IAutoMovieModelDeclaration` with positive limits for its ten piano dimensions, authored key and `pedal` inputs, white and black key repeat courses carrying physical A0-to-C8 key numbers and button joints (`key1` to `key88`), `damperPedalHinge`, `damperPedal`, `lid` hinge (`KEYBOARD_CONSTRUCTION_FALL`) and `keybed` surface.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Helpers `createUprightPianoArchetype` and `declareUprightPiano` compose only direct authored-parameter arithmetic (`octave / 7`, `depth - keyLength`, `width - 2 * cheek`, `step - gap`) and explicit physical key-number arrays; repeat expansion, placement, joint kinematics and inertia are left to the model compiler.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The piano factory `AutoMovieArchetypeUprightPiano.create` declares an upright piano with 88 keys from bass at -X to treble at +X. `AutoMovieArchetypeUprightPiano.test.ts` compiles it across `octave` values 0.165 and 0.164 and seeds 1 and 2 to check 52 white keys spaced by `octave / 7` and 36 black keys centered between neighbors above and nearer the case; `AutoMovieArchetypeInstrument.test.ts` checks selector parity at seeds 1 and 7, mass equality, seed determinism and refusal of nonpositive `octave`.

# src/models/music/AutoMovieArchetypeViolin.ts#AutoMovieArchetypeViolin.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Factory `AutoMovieArchetypeViolin.create` delegates to `createViolinArchetype(params, seed)` and `declareViolin`, returning an `IAutoMovieModelDeclaration` over `INSTRUMENT_BANDS.violin` (12 measured bands from `INSTRUMENT_VIOLIN_SOURCE` and `INSTRUMENT_LUTHIER_SOURCE`), a positive `mass` limit, authored `scroll`, five body and neck boxes, four `string1` to `string4` bars via `declareStrings` and a `neck` grasp bar.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Helpers `createViolinArchetype`, `declareViolin` and `declareStrings` declare only box proportions (`0.4`, `0.2`, `0.4` of `bodyLength`), bridge offset (`neck - scale`), string spread courses and cited material colours; string frames, lengths and mass properties are computed by the model compiler.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The violin factory `AutoMovieArchetypeViolin.create` declares a four-string violin with neck and string contacts. `instrumentCases.ts` cases "instrument-violin" and "instrument-dispatch-violin" verify resolved mass, outer-string length between `scale` and `1.02 * scale` and separation across the neck between `string1` and `string4`; `AutoMovieArchetypeInstrument.test.ts` checks selector parity at seeds 1 and 7, refusal of all 12 violin bands at twice maximum and refusal of inactive `guitarNeckReach`.

# src/models/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.IProducers.uprightPiano

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Signature `AutoMovieArchetypeInstrument.IProducers.uprightPiano` types the upright-piano declaration factory; `PRODUCERS.uprightPiano` references `AutoMovieArchetypeUprightPiano.create` and `INSTRUMENT_PRODUCERS.uprightPiano` references `createUprightPianoArchetype`, both returning an `IAutoMovieModelDeclaration` for the compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

This interface member carries only a callable type signature with no runtime body, and its runtime binding points straight to `AutoMovieArchetypeUprightPiano.create` without wrapping or deriving any piano quantity.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Member `AutoMovieArchetypeInstrument.IProducers.uprightPiano` binds the `uprightPiano` selector branch to `AutoMovieArchetypeUprightPiano.create`. `AutoMovieArchetypeInstrument.test.ts` verifies identical compiled bodies from the selector and direct producer at seeds 1 and 7 plus nonpositive `octave` refusal, and `AutoMovieArchetypeUprightPiano.test.ts` verifies the 88-key spacing and black-key offsets.

# src/models/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.IProducers.guitar

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Signature `AutoMovieArchetypeInstrument.IProducers.guitar` types the guitar declaration factory; `PRODUCERS.guitar` references `AutoMovieArchetypeGuitar.create` and `INSTRUMENT_PRODUCERS.guitar` references `createGuitarArchetype`, supplying the guitar declaration with its octave laws to the compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

This signature is type-only metadata whose runtime binding in `PRODUCERS.guitar` is `AutoMovieArchetypeGuitar.create` directly; no calculation, helper or cache sits on the interface entry.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Member `AutoMovieArchetypeInstrument.IProducers.guitar` binds the `guitar` selector branch to `AutoMovieArchetypeGuitar.create`. `AutoMovieArchetypeInstrument.test.ts` checks selector-to-producer parity at seeds 1 and 7, banded refusals, author `scale` overrides and `guitarNeckReach`/`keyHeight` refusals, while `instrumentCases.ts` case "instrument-guitar" verifies the equal-temperament fret and string contacts.

# src/models/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.IProducers.violin

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Signature `AutoMovieArchetypeInstrument.IProducers.violin` types the violin declaration factory; `PRODUCERS.violin` references `AutoMovieArchetypeViolin.create` and `INSTRUMENT_PRODUCERS.violin` references `createViolinArchetype`, returning the violin's `IAutoMovieModelDeclaration` for the compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `violin` member of `IProducers` is purely a function type with no implementation body, and `PRODUCERS.violin` exposes `AutoMovieArchetypeViolin.create` directly without introducing any computation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Member `AutoMovieArchetypeInstrument.IProducers.violin` binds the `violin` selector branch to `AutoMovieArchetypeViolin.create`. `AutoMovieArchetypeInstrument.test.ts` verifies identical compiled bodies from both entry points at seeds 1 and 7 and out-of-band refusals across the 12 violin bands, and `instrumentCases.ts` case "instrument-dispatch-violin" verifies mass and string spread.

# src/models/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.IProducers.sideDrum

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Signature `AutoMovieArchetypeInstrument.IProducers.sideDrum` types the side-drum declaration factory; `PRODUCERS.sideDrum` references `AutoMovieArchetypeSideDrum.create` and `INSTRUMENT_PRODUCERS.sideDrum` references `createSideDrumArchetype`, returning the side-drum `IAutoMovieModelDeclaration` for the compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

This interface property defines only the side-drum callable signature, and `PRODUCERS.sideDrum` binds straight to `AutoMovieArchetypeSideDrum.create` with no wrapper or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Member `AutoMovieArchetypeInstrument.IProducers.sideDrum` binds the `sideDrum` selector branch to `AutoMovieArchetypeSideDrum.create`. `AutoMovieArchetypeInstrument.test.ts` checks matching compiled bodies at seeds 1 and 7 and out-of-band refusals for `diameter`, `depth` and `mass`, while `instrumentCases.ts` case "instrument-side-drum" verifies mass and the upward batter head.

# src/models/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.IProducers.bugle

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Signature `AutoMovieArchetypeInstrument.IProducers.bugle` types the bugle declaration factory; `PRODUCERS.bugle` references `AutoMovieArchetypeBugle.create` and `INSTRUMENT_PRODUCERS.bugle` references `createBugleArchetype`, returning the bugle's `IAutoMovieModelDeclaration` for the compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `bugle` member of `IProducers` declares only a callable type signature with no body, and `PRODUCERS.bugle` points directly to `AutoMovieArchetypeBugle.create` with no intermediate computation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Member `AutoMovieArchetypeInstrument.IProducers.bugle` binds the `bugle` selector branch to `AutoMovieArchetypeBugle.create`. `AutoMovieArchetypeInstrument.test.ts` checks matching compiled bodies at seeds 1 and 7 plus nonpositive `bell` refusal, and `pocketCases.ts` case "pocket-bugle" checks the bugle resting on its bell rim.
