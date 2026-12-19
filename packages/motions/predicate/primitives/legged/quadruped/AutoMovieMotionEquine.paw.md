# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.paw

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an alternating legged-pose program pawing one fore hoof ahead and scraping it back for authored strokes; the compiler solves the strokes.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Builds a literal alternating request whose pair reaches fore effector z 0.12 then -0.08 with zero bear share, from the authored side and stroke count only.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionEquine.paw: Returns an alternating legged-pose program pawing one fore hoof ahead and scraping it back for authored strokes; the compiler solves the strokes. The public SDK test `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.test.ts` ("equine act %s compiles over its authored phases", row `paw`) exercises `AutoMovieMotionEquine.paw` directly and asserts that equine act paw compiles over its authored phases.
