# src/templates/activity/striking/AutoMovieMotionHumanStageFight.ts#AutoMovieMotionHumanStageFight.backhand

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a backhand slap across the partner's region through the touch template with the backhand preset; the compiler solves the hand arc and contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads literal HUMAN_STAGE_TOUCH.backhand preset values and dominant-hand default into the authored params passed to Touch.touch, computing no hand path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStageFight.backhand: Composes a backhand slap across the partner's region through the touch template with the backhand preset; the compiler solves the hand arc and contact. The concrete case `stagefight-backhand` in `packages/motions/src/executable/cases/feature/stageFightFeatures.ts` exercises `AutoMovieMotionHumanStageFight.backhand` through the public motion composition.
