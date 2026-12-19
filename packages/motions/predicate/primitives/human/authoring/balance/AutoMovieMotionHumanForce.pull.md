# src/primitives/human/authoring/balance/AutoMovieMotionHumanForce.ts#AutoMovieMotionHumanForce.pull

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a two-performer pull as an exertForce operation carrying the partner, grip sites, pulling hand, direction, force and window, and leaves the pull and its reaction to the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function emits the literal exertForce record from its required force props and invokes no helper; force application and balance response are compiler work.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanForce.pull declares: It declares a two-performer pull as an exertForce operation carrying the partner, grip sites, pulling hand, direction, force and window, and leaves the pull and its reaction to the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/balance/AutoMovieMotionHumanForce.test.ts ("AutoMovieMotionHumanForce declarations", "pull exerts the authored force on the partner over its window") compiles AutoMovieMotionHumanForce.pull with a partner and checks each partner force record's subject and window and that the summed constant force equals the authored direction times its magnitude.
