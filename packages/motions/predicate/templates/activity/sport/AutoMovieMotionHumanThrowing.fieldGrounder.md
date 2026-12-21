# src/templates/activity/sport/AutoMovieMotionHumanThrowing.ts#AutoMovieMotionHumanThrowing.fieldGrounder

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Template `AutoMovieMotionHumanThrowing.fieldGrounder` composes a `stand` base with `AutoMovieMotionHumanTrunk.crouch` (`knee` flexion with flat heels and trunk `pitch`) and either `AutoMovieMotionHumanIntercept.take` or `AutoMovieMotionHumanIntercept.takeGloved` (`worn` glove `pocket` site) across the fixed `set`, `ready` (still hold) and `relax` phases, decisive at `ready`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The template forwards authored phase durations (`set`, `hold`, `relax`), crouch angles (`knee`, `pitch`) and `grounder` reception parameters directly into primitive operands without computing grounder bounce trajectories, glove intercepts or lower-body inverse kinematics locally.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The test `"one hand receives a launched apple and a worn pocket receives a grounder"` in `packages/motions/src/templates/activity/sport/AutoMovieMotionHumanThrowing.test.ts` constructs `AutoMovieMotionHumanThrowing.fieldGrounder` with `glove: "fielder-glove"` and `after: 0.47`, asserting the `intercept` operand's `ready` instant, `0.47` delay, batter `against` reference and worn glove `pocket` receiver.
