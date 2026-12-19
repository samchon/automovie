# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.confront

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Calls approach with the authored confrontation context combined with HUMAN_GAIT_CONFRONT, returning the prepared face-to-face approach.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

confront only merges the fixed HUMAN_GAIT_CONFRONT data into params before calling approach; target mapping, gap declaration and compilation remain in Step.approach and performTravel with no calculation here.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanGait.confront declares: Calls approach with the authored confrontation context combined with HUMAN_GAIT_CONFRONT, returning the prepared face-to-face approach. The public SDK feature cases in packages/motions/src/executable/cases/feature/gaitFeatures.ts ("tiptoe", "stroll", "hurry") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
