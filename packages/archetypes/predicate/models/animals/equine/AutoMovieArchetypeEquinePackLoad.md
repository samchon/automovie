# src/models/animals/equine/AutoMovieArchetypeEquinePackLoad.ts#AutoMovieArchetypeEquinePackLoad.prepare

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

One box is declared and returned for both sides, with a `base` surface that rests on a pad. The author states the box and the pad; seating a load on the horse is left to whoever attaches the two sites.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The pad supplies only upper limits: its length, and the half of its span that lies on one side. The compiler compares the box with them. Mass is the author's.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The test `packLoad.test.ts` matches the compiled box with the compiled pad's site, reports empty and oversized dimensions by name, and reports the load sites on a riding saddle. `equineTack.test.ts` admits a flush pair and reports both overhangs of a larger one. The cases that state a fault now ask for the drawn result beside it, and no run has shown that yet. Repair: read these tests in the next CI run.

- satisfied: false
