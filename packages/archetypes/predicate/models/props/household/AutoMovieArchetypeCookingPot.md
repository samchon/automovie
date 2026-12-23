# src/models/props/household/AutoMovieArchetypeCookingPot.ts#AutoMovieArchetypeCookingPot.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A saucepan has one straight rod out from its wall and a stockpot two bars, each on two arms. Both share a steel well of a round floor and an upright round wall, and neither has a lid. Rod and arms start inside the wall's thickness; the compiler finds where each arm meets the curve and spreads the author's mass over the parts. A lid with its own knob, declared beside the pot in `container-geometry/createCookingPotArchetype.ts`, closes it.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The rod's 18 cm and the stockpot bars' length and stand-off are named design constants. Their heights are declared a grip's width below the rim, and the arms' roots are casts onto the wall that the compiler solves. No parameter reaches these constants or the wall; each becomes an input with a default.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The tableware cases hold the saucepan 18 cm out, mirror the stockpot's two grips, and refuse a negative diameter.

- satisfied: true
