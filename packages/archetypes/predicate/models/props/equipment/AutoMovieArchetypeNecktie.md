# src/models/props/equipment/AutoMovieArchetypeNecktie.ts#AutoMovieArchetypeNecktie.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A tied necktie is a neckband, a knot and two blades, with the knot's drop as a slider that carries both blades. A bow tie is a rigid knot, two wings and a band. A necktie's blades and a bow tie's wings hang limp once the author gives their cloth, and the compiler solves that hanging.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The two blades lie one cloth behind the other by the stated thickness. The knot is a solid shape: nothing ties or unties it.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The tail lies against the back of the blade, the blade comes down with its loosened knot, and only the two blades, or a bow tie's two wings, yield when a cloth is given. Loosening past the stop and a tail wider than its blade are refused.

- satisfied: false
