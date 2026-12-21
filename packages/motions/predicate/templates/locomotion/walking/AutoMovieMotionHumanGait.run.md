# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.run

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Use the supplied running pace or request the run gait. Bind one travel operation as the base and as the source of phase duration.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanGait.run` forwards `AutoMovieMotionHumanStep.prepareWalk({ pace: 'run', ...props })` to `travel` under the `run` family, leaving waypoint routing, aerial gait timing and interruption cuts to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Use the supplied running pace or request the run gait. The public SDK feature cases in packages/motions/src/executable/cases/feature/gaitFeatures.ts ("tiptoe", "stroll", "hurry"); packages/motions/src/executable/cases/feature/sportFieldFeatures.ts ("sport-high-jump", "run", "fosburyFlop") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
