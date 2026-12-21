# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.lieOnSurface

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Bind lieOn to an edge and a surface on the same prop.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Constructs the stage cue list ("lateral" first when position is "supine", then "seated" when rise is true or position otherwise) and forwards prop, edge, optional surface, position and rise to AutoMovieMotionHumanBase.lieOn with transferClock. Computes no surface-edge heights, leg-swing arcs or mattress clearance.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

See `src/templates/locomotion/floor/AutoMovieMotionHumanFloor.test.ts`. The bed test checks both lateral transfers and carrier contact. This SDK case is unverified.
