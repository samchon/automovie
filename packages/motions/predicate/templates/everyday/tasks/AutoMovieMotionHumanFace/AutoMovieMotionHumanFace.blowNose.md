# src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.blowNose

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The blowNose declaration brings the head and hand toward the nose together.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanFace.blowNose` composes `bow(p.head)`, one `Reach.arm` contact on `nose` via `tool(p, 'palm')` and an optional mimed `nose` contact; head tilt blending and reach IK belong to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The runtime promise requires authored head flexion at atNose and a return to entry.
