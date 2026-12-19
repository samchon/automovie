# src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.follow

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares walking with a partner while keeping the entered offset as a stepLocomote operation in walk mode with the authored partner and anchor in its entrain field, which the Motion compiler resolves.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls the local locomote constructor with literal walk mode, start and end names and an entrain record built only from the partner and anchor props; no tracking, trailing or pace calculation happens here.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanStep.follow declares: It declares walking with a partner while keeping the entered offset as a stepLocomote operation in walk mode with the authored partner and anchor in its entrain field, which the Motion compiler resolves. The public SDK test packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.test.ts ("AutoMovieMotionHumanStep declarations", "follow walks with a partner keeping the partner's step times") compiles AutoMovieMotionHumanStep.follow against a partner walk anchor and checks the entrained toe-off and heel-strike events, the partner composition, and the shared verdicts and determinism of the paired walk.
