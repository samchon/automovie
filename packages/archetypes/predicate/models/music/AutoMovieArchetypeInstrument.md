# src/models/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

This picks the piano, guitar, violin, bugle or side drum that the author names and returns that family's declaration. It adds no part, band or site of its own.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

It is a switch over five kinds. What reaches the compiler is the chosen family's unresolved draw, with the author's parameters and seed unchanged.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The unit test shows that each kind equals what its own family builds from the same seed. It refuses another kind's dimension and one at twice its maximum by name.

- satisfied: true

# src/models/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.createCymbal

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A fixed crash cymbal on a tripod: plate, bell, mast and one leg repeated three times, with strike sites on the edge and the bell. The plate does not swing, and no joint claims that it does.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The plate's radius is eight inches in metres. Its underside is the height less the thickness, and the mast ends at the compiled plate instead of a computed height.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The unit test measures the 16-inch plate on the mast's top and strikes the rim at -Z and the raised bell, both facing up. It also runs the shared model checks on it.

- satisfied: false

# src/models/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.createDrumstick

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A shaft, a tapering neck and a bead make one rigid stick with a grip and a striking face. Length and diameter are the 5A's; bead, grip and mass are parameters.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The shaft ends at an authored fraction of the length and the neck runs on into the bead. Setting the grip out by the bead's radius is written in the site itself.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The unit test finds 16 inches from butt to bead, 50 g, and the bead's tangent point as far off the axis as the grip.

- satisfied: false

# src/models/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.createViolinBow

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The bow is declared rigid: stick, frog, head and a flat ribbon of hair, held at the frog and touching the string at both ends of the ribbon. Bending of stick and hair is not declared.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The catalogue's overall and hair lengths and head height are used as read, and the frog's place is their difference. The remaining thicknesses are the author's.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The unit test reads 745 mm overall, 649 mm of hair and 61 g, and finds both hair contacts facing down from the ribbon's ends.

- satisfied: false

# src/models/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.IProducers.uprightPiano

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The upright piano's own function is listed here, with keys that go down and hinges for the fallboard and the pedal.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The table stores a reference. Laying out the 88 keys happens in the piano's declaration.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The instrument test compares the piano family with the selector, and the piano's own test counts and spaces the keys.

- satisfied: false

# src/models/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.IProducers.guitar

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

An author reaches the guitar's declaration by this key: boxes for the body and neck, six strings and a bar for every fret.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Fret distances are a law in the guitar's repeat. No table of them passes through this entry.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The guitar built here and by the selector are held equal in the instrument test, which also refuses an octave law supplied as a dimension.

- satisfied: false

# src/models/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.IProducers.violin

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The violin alone stands under this key. Its bow is a separate declaration that the author makes with `createViolinBow`.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The function is given out as it is, with the published measures of the violin's size left for the compiler to draw from.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The instrument cases measure the string length, and the unit test finds the direct violin equal to the selected one.

- satisfied: false

# src/models/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.IProducers.sideDrum

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

This names the function that declares the side drum as one solid cylinder. Sticks are declared apart, by `createDrumstick`.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The entry adds no diameter or depth. The drum's family draws them unless the author fixes them.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The unit test weighs the side drum at its resolved mass and equates the drum's family with the selector.

- satisfied: false

# src/models/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.IProducers.bugle

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The bugle's function is offered here. Its result is a rigid horn with a grip and a mouthpiece, and no sound is promised.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Bends and bell are placed by the bugle's family. Nothing about them is known in this table.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

One comparison in the instrument test sets the bugle's family against the selector for every seed it tries.

- satisfied: false
