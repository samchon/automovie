# src/models/music/AutoMovieArchetypeCello.ts#AutoMovieArchetypeCello.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

By kind this declares a cello on its endpin, with body, neck, bridge, pegs and four strings, or its bow. The author gives the sizes of the body, neck, fingerboard, bridge and bow and where the bridge stands. The fittings have no inputs of their own. Five constraints on the bouts, strings, bridge and frog are left for the compiler to test. The pegs and the endpin in `cello/declareCelloBody.ts` have no joints, so the cello can be neither tuned nor set to its player; a knob for each peg and a slider for the pin replace the fixed parts.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

`declareCelloBody.ts` fixes, as shares no author can set, the size and side of the sound holes from the waist and the body, the bridge's three widths from the string spacing, the tailpiece's size and place, the pegs' places along the pegbox, and the neck's thickness. They describe one cello's fittings; the repair is an input for each that differs between instruments. The fingerboard and neck lie on the straight line from the nut to the author's projection on the bridge, so they stay under the strings at any neck length. No playing law is implied: a string is a straight rod between bridge and nut. That the bridge stands between the sound holes is a sum of sizes in `createCelloArchetype.ts`, because a declaration cannot yet state that parts stay clear of one another. These sums belong to this model alone and leave when the compiler refuses the same sizes for any model.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The cello cases keep each string clear of the fingerboard, on a short neck too, and the bow's hair clear of its stick, with the two ends of the hair its length apart. `AutoMovieArchetypeCello.test.ts` refuses the other kind's measures and a waist wider than the upper bout.

- satisfied: true
