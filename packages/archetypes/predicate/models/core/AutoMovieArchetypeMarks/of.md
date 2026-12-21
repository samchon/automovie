# src/models/core/AutoMovieArchetypeMarks.ts#AutoMovieArchetypeMarks.of

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeMarks.of` returns an arrow and any extent mark for every affordance, named by path and grouped by its kind, in world space under the optional placement and arrow length; `AutoMovieArchetypeMarks.test.ts` checks the barrier marks, their origins, moved placement and custom arrow length.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Delegates the inspection marks of the given affordances to `AutoMovieGeometryAffordanceMarks.of` in `@automovie/geometry` as a preserved compatibility forwarding wrapper.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The method only forwards the path, affordances, placement and arrow length to `@automovie/geometry`'s marks service; it computes no mark geometry.
