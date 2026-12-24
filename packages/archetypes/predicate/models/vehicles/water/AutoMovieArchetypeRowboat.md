# src/models/vehicles/water/AutoMovieArchetypeRowboat.ts#AutoMovieArchetypeRowboat.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

This is the boat of kind rowboat: a transom hull with a rowing thwart, a second thwart ahead, a stern seat and a pair of oars. Each oar lies between the two horns of a lock whose shank turns in the gunwale, and its blade feathers. One lock stands a step higher, so the handles, which overlap amidships, pass over each other.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Only the kind is added to the author's parameters. The oar's length and the thwart's place are declared laws of the beam that an author may replace, and every other size is a read hull's or an authored reference.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

It equals the boat of its kind in parts and dimensions, and a negative draft is reported. A named case places the forward thwart 32 in ahead of the rower's, the left lock its step above the right one, the two handles apart and each oar free in its lock. The cases that state a fault now ask for the drawn result beside it, and no run has shown that yet. Repair: read these tests in the next CI run.

- satisfied: false
