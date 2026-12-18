# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.lieOnSurface

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Moves between an edge seat and lying on a raised surface through floorLieOnSurface, declaring lowering or sit-up and lateral phases around AutoMovieMotionHumanBase.lieOn and returning the prepared transition.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

floorLieOnSurface builds literal phase names, ranges and times from the authored prop, surface, edge, position, rise and hold and compiles through prepareFloorBase; the compiler computes the edge transition and lying support.
