# src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.applyLipstick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The applyLipstick declaration brings an index tip or held lipstick across the mouth.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanFace.applyLipstick` emits one single-stroke `Reach.arm` sweep from `mouth` to `p.to` using `tool(p, 'indexTip')` (plus a `mouth` contact when mimed), leaving lip-contour tracking to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The runtime promise requires the working tip at the lips at atMouth.
