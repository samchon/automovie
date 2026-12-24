# src/models/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

This picks the piano, guitar, violin, bugle or side drum that the author names and returns that family's declaration. It adds no part, band or site of its own. What the five families still lack, as their own statements say, is lacking here.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

It is a switch over five kinds. What reaches the compiler is the chosen family's unresolved draw, with the author's parameters and seed unchanged. The violin's and the guitar's builds hold quotients of declared lengths, which this passes on.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The unit test shows that each kind equals what its own family builds from the same seed. It reports another kind's dimension, and a banded one at zero or at twice its maximum, by name. The cases that state a fault now ask for the drawn result beside it, and no run has shown that yet. Repair: read these tests in the next CI run.

- satisfied: false

# src/models/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.createCymbal

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A cymbal rocks on the felt of a tripod: plate, bell, felt, mast and one leg repeated three times, with strike sites on the edge and the bell and a hinge that lowers the struck edge. The author sizes all of it; the diameter is a 16-inch crash's and the felt and the rock are authored where none is stated. The plate is a flat disc where a real one is bowed, and it rocks about one axis only.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The plate's underside is its height less its thickness, and the felt and the mast end at the compiled plate instead of at computed heights. A relation reports a rock or a felt with which the plate would enter the mast.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The unit test measures the 16-inch plate on its felt and the felt on the mast, and finds the edge at -Z and the raised bell, both facing up. The instrument cases rock a wider cymbal to its end and find the struck edge lower and the plate clear of the mast, and see a rock too far for its felt reported. The cases that state a fault now ask for the drawn result beside it, and no run has shown that yet. Repair: read these tests in the next CI run.

- satisfied: false

# src/models/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.createDrumstick

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A shaft, a shoulder that tapers and a bead make one rigid stick with a grip round the shaft's axis and a striking face. Length and diameter are the 5A's unless the author states another stick's; bead, grip, mass and colour are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The shaft ends at an authored fraction of the length. The shoulder's length is what the shaft and the bead's radius leave of the whole, and a relation keeps the bead off the shaft. The grip's distance from the butt is the author's.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The unit test finds 16 inches from butt to bead, 50 g, the bead's tangent point on its +Z side and the grip on the shaft's axis. A case builds a stick of an author's length and thickness and measures both and the width the hand closes on. The case that measures the tapered shoulder on the shaft's end has not run. Repair: read it in the next CI run.

- satisfied: false

# src/models/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.createViolinBow

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The bow is declared rigid: stick, frog, head and a flat ribbon of hair, held at the frog and touching the string at both ends of the ribbon. The author may state the lengths, the head's height and the mass of another bow. Bending of stick and hair waits for an engine function named in the code.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The catalogue's overall and hair lengths, head height and mass stand where the author states none, and the frog's place is the difference of the lengths. Relations keep the hair off the stick and the frog off the head.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The unit test reads 745 mm overall, 649 mm of hair and 61 g, and finds both hair contacts facing down from the ribbon's ends. A case builds a shorter bow, measures it and finds its hair hanging free under the stick.

- satisfied: true

# src/models/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.IProducers.uprightPiano

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The upright piano's own function is listed here, with keys that go down and hinges for the fallboard and the pedal. What the piano's statement leaves open holds here too.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The table stores a reference. Laying out the 88 keys happens in the piano's declaration.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The instrument test calls this entry with the piano's parameters and holds its result equal to the selector's for every seed it tries. The piano's own test counts and spaces the keys.

- satisfied: true

# src/models/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.IProducers.guitar

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

An author reaches the guitar's declaration by this key: a hollow waisted body, a neck with its frets, six strings and six pegs that turn. Its open points are the guitar's own.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Fret distances are a law in the guitar's repeat. No table of them passes through this entry.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The instrument test calls this entry and holds the guitar it builds equal to the selector's. It also reports an octave law supplied as a dimension. The cases that state a fault now ask for the drawn result beside it, and no run has shown that yet. Repair: read these tests in the next CI run.

- satisfied: false

# src/models/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.IProducers.violin

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The violin alone stands under this key. Its bow is a separate declaration that the author makes with `createViolinBow`. Its flat plates and still strings remain open.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The function is given out as it is, with the published measures of the violin's size left for the compiler to draw from.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The instrument cases measure the string length, and the unit test finds the violin that this entry builds equal to the selected one.

- satisfied: true

# src/models/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.IProducers.sideDrum

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

This names the function that declares the side drum as a hollow shell with two skins, their hoops and the snares. Sticks are declared apart, by `createDrumstick`. The skins do not give.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The entry adds no diameter or depth. The drum's family draws them unless the author fixes them.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The unit test weighs the side drum at its resolved mass and equates what this entry builds with the selector.

- satisfied: true

# src/models/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.IProducers.bugle

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The bugle's function is offered here. Its result is a folded hollow horn with a grip and a mouthpiece, and no sound is promised. Its bends are still solid.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Bends and bell are placed by the bugle's family. Nothing about them is known in this table.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

One comparison in the instrument test sets this entry against the selector for every seed it tries.

- satisfied: true
