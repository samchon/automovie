# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.lieOnSurface

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Bind lieOn to an edge and a surface on the same prop.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Constructs the stage cue list ("lateral" first when position is "supine", then "seated" when rise is true or position otherwise) and forwards prop, edge, optional surface, position and rise to AutoMovieMotionHumanBase.lieOn with transferClock. Computes no surface-edge heights, leg-swing arcs or mattress clearance.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

See `src/templates/locomotion/floor/AutoMovieMotionHumanFloor.test.ts` (`"the bed supports the side transfer in both directions"`). The test prepares seating on a single bed followed by `lieOnSurface` (`rise: false` and `rise: true`, `edge: "rightSide"`, `position: "supine"`) through `AutoMovieCompiler.motion.prepare`, checking lateral-to-supine transfer order and bed-surface carrier contact.
