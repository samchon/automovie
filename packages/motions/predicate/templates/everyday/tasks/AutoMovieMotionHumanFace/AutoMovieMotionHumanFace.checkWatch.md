# src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.checkWatch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The checkWatch declaration brings the left wrist into its watch-reading frame.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanFace.checkWatch` emits one left-`wrist` frame-aligned `Reach.arm` goal to `p.target` with decisive `atWatch`, leaving forearm supination and wrist orientation to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The runtime promise requires the raised left hand at atWatch.
