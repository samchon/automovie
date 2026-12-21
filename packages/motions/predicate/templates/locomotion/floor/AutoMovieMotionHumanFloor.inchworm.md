# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.inchworm

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Select inchworm for a counted crawl.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Forwards props and the required rise duration to crawl with kind set to "inchworm", appending the rising recovery phase after the counted cycles. Computes no hand-walkout reach distances, pike flexion angles or standing-recovery torques.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

See `src/templates/locomotion/floor/AutoMovieMotionHumanFloor.test.ts` ("the three forms of travel on hands and feet reach their travel phase"). The test compiles `inchworm` for 2 cycles with `rise: 1` and verifies the `down` entry cue completes before `action.interval.end`.
