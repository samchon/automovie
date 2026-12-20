# src/primitives/human/authoring/variation/AutoMovieMotionHumanSecondary.ts#AutoMovieMotionHumanSecondary.follow

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Kinematics drives the chain from the keyed pose beneath it. Author its natural frequency in hertz and damping ratio explicitly. Zero damping permits continued oscillation until the window releases the chain.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanSecondary.follow constructs only the literal follow operation from its props with no helper, integration or overshoot calculation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The public SDK test in `AutoMovieMotionHumanSecondary.test.ts` checks wrist motion behind an accelerating root, release at the named boundary and repeatable seeks. It checks that preparation accepts zero damping and identifies invalid or missing response values at their authored paths.
