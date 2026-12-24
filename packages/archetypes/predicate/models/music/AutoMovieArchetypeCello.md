# src/models/music/AutoMovieArchetypeCello.ts#AutoMovieArchetypeCello.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

By kind this declares a cello on its endpin, with body, neck, bridge, pegs and four strings, or its bow. Each peg turns and the endpin slides into the body. A turned peg does not tighten its string and the bow's screw not its hair, because no engine function winds a cord, and nothing holds the drawn pin, because no joint can hold itself. `declareCelloBody.ts` and `declareCelloBow.ts` mark the places. A string is a straight rod. The body, neck and strings are the ones a violin has too, declared once in `buildBowed.ts`.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The author gives every outer measure. Outline, plates, sound holes, bridge, tailpiece, neck, strings, pegs and endpin, and the bow's screw, winding, hair and head, are inputs of the builds with authored defaults. The fingerboard and neck lie on the straight line from the nut to the author's projection on the bridge, and a relation keeps the strings off them at any neck length. Five constraints in `createCelloArchetype.ts` keep the bouts in order, the strings on the neck, the bridge between the sound holes and the frog short. They are particular to this model and leave when a general check reports the same sizes; a relation cannot name a hole.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The cello cases keep each string clear of the fingerboard, on a short neck too, and the bow's hair clear of its stick, with the two ends of the hair its length apart. `AutoMovieArchetypeCello.test.ts` reports the other kind's measures and a waist wider than the upper bout. The turned peg, the pushed-in pin, the turned screw, a smaller cello and a shorter bow have not run yet.

- satisfied: false
