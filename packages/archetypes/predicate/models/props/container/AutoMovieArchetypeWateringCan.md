# src/models/props/container/AutoMovieArchetypeWateringCan.ts#AutoMovieArchetypeWateringCan.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A hollow can has two handles, a fill opening and a slanted spout that ends in a pierced rose. The way for the water is really open from the outlet in the wall to the holes of the rose. How water stands in the can and pours from it is not declared: the compiler has no liquid yet, and the can needs no change for one.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The spout's end is stated by its rise and its reach. Each point of the spout's root is a line cast straight back onto the round wall, so the compiler finds where the two meet, and nothing reaches into the can. The outlet's half width is a projection law that the compiler evaluates. The room a hand needs at the handles is the author's.

The outlet itself is not. `OUTLET` and `OUTLET_HEIGHT` in `src/internal/watering-can/createWateringCanArchetype.ts` fix its size for every can, because the wall is three stacked rings and each of the root's 24 points has to know which ring it meets. Two linear rows report a root too small or too thick for that. The `@todo` there names the hole through a round wall that replaces all of it.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The cases look into the fill opening, through the spout and out of a hole in the rose, set the spout's end at its rise and reach, and bring its root onto the wall for the reference and for a root half as wide as the can. Each constraint they break is reported for its own reason, the spout that ends too low and the rose in the body among them. The cases that state a fault now ask for the drawn result beside it, and no run has shown that yet. Repair: read these tests in the next CI run.

- satisfied: false
