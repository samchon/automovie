# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.sprint

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Delegates the authored run context to run with pace set to sprint, returning the prepared run result.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

sprint changes only the pace option to the literal sprint value before calling run; run's declareWalk and performTravel helpers produce the travel declaration and compiler call without hidden arithmetic in sprint.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanGait.sprint declares: Delegates the authored run context to run with pace set to sprint, returning the prepared run result. The public SDK feature cases in packages/motions/src/executable/cases/feature/gaitFeatures.ts ("tiptoe", "stroll", "hurry"); packages/motions/src/executable/cases/feature/relayFeatures.ts ("athletics", "sprint", "relayPass") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
