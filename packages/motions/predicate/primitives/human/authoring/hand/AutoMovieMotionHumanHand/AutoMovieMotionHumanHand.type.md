# src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.type

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a text's keys as `pressSites` contacts on the keyboard prop; the Motion compiler chooses the hands and digits and solves the presses.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls `src/internal/hand/declareHumanTypedContacts.ts#declareHumanTypedContacts`, which expands each character into the keyboard's literal site name using the `HUMAN_TOUCH_TYPING_COLUMNS` lookup table and attaches the declared side, digit and pause. It computes no digit angle or pose.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanHand.type: Motion primitive. It declares a text's keys as `pressSites` contacts on the keyboard prop; the Motion compiler chooses the hands and digits and solves the presses. The public SDK test `packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.test.ts` ("hand type maps every character to its keyboard site and finger") exercises `AutoMovieMotionHumanHand.type` with keyboard `kb` and text `Ab`, asserting a `pressSites` operation with contacts on `kb.a` and `kb.b`, the first on the left hand with a digit.
