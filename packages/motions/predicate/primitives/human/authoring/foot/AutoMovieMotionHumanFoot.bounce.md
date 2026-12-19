# src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.ts#AutoMovieMotionHumanFoot.bounce

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a seated foot bouncing its heel about its planted ball as a footBounce operation with the authored window, rate or count and lift or angle, leaving the motion to the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function wraps the supplied props directly in the literal footBounce record and calls no helper; no heel height or rotation is computed here.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFoot.bounce declares: It declares a seated foot bouncing its heel about its planted ball as a footBounce operation with the authored window, rate or count and lift or angle, leaving the motion to the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.test.ts ("AutoMovieMotionHumanFoot declarations", "bounce rocks a seated foot's heel on its beat and refuses a standing entry") compiles count-angle and rate-lift bounces through AutoMovieMotionHumanFoot.bounce, checks heelPeak and heelDown, the heel rise and return, the standing-entry base refusal, and the shared verdicts and determinism of the seated bounce after sitting.
