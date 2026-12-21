# src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.selfie

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The selfie declaration brings the held or mimed screen out to the selfie frame.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanFace.selfie` emits one `display(p)` frame-aligned `Reach.arm` goal (`held` `screen` or `grip`) to `p.target` with decisive `atCamera`, leaving extended-arm framing kinematics to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The runtime promise requires the acting arm extended beyond the reading pose.
