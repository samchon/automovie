# src/primitives/human/authoring/balance/AutoMovieMotionHumanForce.ts#AutoMovieMotionHumanForce.pull

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a two-performer pull as an exertForce operation carrying the partner, grip sites, pulling hand, direction, force and window, and leaves the pull and its reaction to the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function emits the literal exertForce record from its required force props and invokes no helper; force application and balance response are compiler work.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanForce.pull declares: It declares a two-performer pull as an exertForce operation carrying the partner, grip sites, pulling hand, direction, force and window, and leaves the pull and its reaction to the Motion compiler. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
