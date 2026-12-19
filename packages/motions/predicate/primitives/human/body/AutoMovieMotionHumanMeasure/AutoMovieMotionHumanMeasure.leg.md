# src/primitives/human/body/AutoMovieMotionHumanMeasure.ts#AutoMovieMotionHumanMeasure.leg

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Measures the straight leg from the hip to the authored ankle or sole endpoint through src/compiler/AutoMovieMotionBodyCompiler.ts#AutoMovieMotionBodyCompiler.compile for the leg query.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanMeasure.leg calls AutoMovieMotionBodyCompiler.compile with the leg query and returns its measureHumanLeg value; no body segment arithmetic is performed here.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanMeasure.leg declares: Measures the straight leg from the hip to the authored ankle or sole endpoint through AutoMovieMotionBodyCompiler.compile for the leg query. The public SDK test packages/motions/src/primitives/human/body/AutoMovieMotionHumanMeasure.test.ts ("leg measures the straight hip chain to ankle and sole for small and large bodies") calls leg for ankle and sole on average and small fixture bodies, checks the default equals ankle, sole adds the authored ankle height to the ankle length, both remain positive, and the small body's sole is shorter than the average body's.
