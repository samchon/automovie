# src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.ts#AutoMovieMotionHumanFoot.rock

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a standing foot rocking its heel or forefoot about a fixation point through the authored angle and instants as a footPlant operation, leaving the rocker pose and contact to the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It builds the rock's turn keyframes from the authored start, peak, hold end, end and angle and passes them to the local plant builder with zero fall; no height or rotation is solved here, and the compiler computes the rocking contact.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFoot.rock declares: It declares a standing foot rocking its heel or forefoot about a fixation point through the authored angle and instants as a footPlant operation, leaving the rocker pose and contact to the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.test.ts ("AutoMovieMotionHumanFoot declarations", "rock raises the heel to its angle and returns flat with the ball fixed") compiles ball and heel rocks through AutoMovieMotionHumanFoot.rock, checks the raised free end and fixed bearing socket, the return flat, the angle refusal, and the shared verdicts and determinism of the rock.
