# src/models/core/AutoMovieArchetypeArticulation.ts#AutoMovieArchetypeArticulation.kinds

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeArticulation.kinds` returns a fresh unique list of the hinge, slider, knob, button, trigger, crank, wheel and pedal articulation kinds; `AutoMovieArchetypeArticulation.test.ts` checks the documented set, uniqueness and that a second call returns a new list.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Returns the articulation kinds that Core's `AutoMovieGeometryAffordanceArticulation.kinds` lists; no family declares a second list.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The method only forwards to the Core affordance articulation service and carries no hidden calculation.
