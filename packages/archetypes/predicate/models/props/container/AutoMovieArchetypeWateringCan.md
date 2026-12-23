# src/models/props/container/AutoMovieArchetypeWateringCan.ts#AutoMovieArchetypeWateringCan.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A hollow can has two handles, a fill opening and a slanted spout that ends in a pierced rose. The way for the water is really open from the outlet in the wall to the holes of the rose, but no water is declared in it.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The spout's end is stated by its rise and its reach. Each point of the spout's root is a line cast straight back onto the round wall, so the compiler finds where the two meet, and nothing reaches into the can. The outlet's half width is a projection law that the compiler evaluates. The outlet's height and the root's 24 points are fixed so that each point's line knows which ring of the wall it meets; two linear rows refuse a root too small or too thick for that. The room a hand needs at the handles is the author's.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The cases look into the fill opening, through the spout and out of a hole in the rose, set the spout's end at its rise and reach, and bring its root onto the wall for the reference and for a root half as wide as the can. Each constraint they break is refused for its own reason, the spout that ends too low and the rose in the body among them.

What is unproven: `wateringCanCases.ts` has not run since the spout was seated on the wall, so the compiler has not yet accepted the curved seam; a run that passes repairs this section.

- satisfied: false
