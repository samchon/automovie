# src/primitives/human/perform/AutoMovieMotionHumanWater.ts#AutoMovieMotionHumanWater.immersed

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares floating, gliding, stroking or stopping in water as an immersed operation carrying the authored water surface, speed, stroke or stop and instants, which no rigid contact supports and which the Motion compiler resolves.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body returns the literal immersed declaration with the caller's props unchanged and calls no helper; buoyancy, drag and stroke motion are computed by the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanWater.immersed declares floating, gliding, stroking or stopping in water with the authored water surface, speed, stroke or stop and instants, with no rigid contact support, and the Motion compiler resolves it. The public SDK feature cases swim-immersed-float, swim-immersed-breaststroke and swim-butterfly in packages/motions/src/executable/cases/feature/swimFeatures.ts compile it through AutoMovieMotionHumanSwimming and judge the compiled result and shared motion laws.
