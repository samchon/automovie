# src/primitives/human/authoring/hand/AutoMovieMotionHumanWeapon.ts#AutoMovieMotionHumanWeapon.strike

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns only the strike part declaration carrying the authored props; the compiler plans the blow and its contact.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Constructs the literal strike object from its props with no helper call, pose read, loop or derived value.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanWeapon.strike: Returns only the strike part declaration carrying the authored props; the compiler plans the blow and its contact. The public SDK test `packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanWeapon.test.ts` ("weapon strike keeps the striking point, target and outcome") exercises `AutoMovieMotionHumanWeapon.strike` directly and asserts that weapon strike keeps the striking point, target and outcome.
