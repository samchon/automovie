# src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.clasp

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares one hand closing round a partner's same-side hand as a `handClose` operation; the Motion compiler fits the closed fingers to the partner's palm.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper; it builds the literal `handClose` props and selects the partner's `palmLeft` or `palmRight` site from the given side, with no computed pose or contact.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanMeeting.clasp closes a hand on the partner's same-side palm as a handClose operation. The public SDK tests 'closes the named hand on the partner's same-side palm and compiles as a handClose part' and 'meeting clasp closes the hand on the partner's same-side palm' in packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.test.ts verify the palm target for each side, the operation type and compiled preparation.
