# src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.slip

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares sliding down an incline on both soles as a glide operation made through AutoMovieMotionHumanBase.slide with the authored plane, friction coefficient and window for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It adds the literal soles part to the authored props and forwards them to AutoMovieMotionHumanBase.slide; no incline, slip or stopping computation happens in this primitive.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanStep.slip declares: It declares sliding down an incline on both soles as a glide operation made through AutoMovieMotionHumanBase.slide with the authored plane, friction coefficient and window for the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.test.ts ("AutoMovieMotionHumanStep declarations", "slip slides both soles down an incline") compiles AutoMovieMotionHumanStep.slip on a tilted plane and checks the left sole traveling down the incline.
