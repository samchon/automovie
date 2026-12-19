# src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.clasp

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares one hand closing round a partner's same-side hand as a `handClose` operation; the Motion compiler fits the closed fingers to the partner's palm.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper; it builds the literal `handClose` props and selects the partner's `palmLeft` or `palmRight` site from the given side, with no computed pose or contact.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanMeeting.clasp` keeps its promise: Motion primitive. It declares one hand closing round a partner's same-side hand as a `handClose` operation; the Motion compiler fits the closed fingers to the partner's palm. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.
