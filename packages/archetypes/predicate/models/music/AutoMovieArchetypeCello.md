# src/models/music/AutoMovieArchetypeCello.ts#AutoMovieArchetypeCello.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

By kind this declares a cello on its endpin, with body, neck, bridge, pegs and four strings, or its bow. The author gives every measure, and five constraints on the bouts, strings, bridge and frog are left for the compiler to test.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The outline and every fitting stand at authored shares of the body, the neck, the bridge or the string spacing, composed as expressions. The fingerboard and neck lie on the straight line from the nut to the author's projection on the bridge, so they stay under the strings at any neck length. No playing law is implied: a string is a straight rod between bridge and nut. That the bridge stands between the sound holes is still a sum of sizes, because a declaration cannot yet state that parts stay clear of one another.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The cello cases keep each string clear of the fingerboard, on a short neck too, and the bow's hair clear of its stick, with the two ends of the hair its length apart. `AutoMovieArchetypeCello.test.ts` refuses the other kind's measures and a waist wider than the upper bout.

- satisfied: true
