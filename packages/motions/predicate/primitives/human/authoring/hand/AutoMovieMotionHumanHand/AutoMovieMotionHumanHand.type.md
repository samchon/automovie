# src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.type

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a text's keys as `pressSites` contacts on the keyboard prop; the Motion compiler chooses the hands and digits and solves the presses.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls `src/internal/hand/declareHumanTypedContacts.ts#declareHumanTypedContacts`, which expands each character into the keyboard's literal site name using the `HUMAN_TOUCH_TYPING_COLUMNS` lookup table and attaches the declared side, digit and pause. It computes no digit angle or pose.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanHand.type` keeps its promise: Motion primitive. It declares a text's keys as `pressSites` contacts on the keyboard prop; the Motion compiler chooses the hands and digits and solves the presses. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.
