# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.walk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a walk to a floor point through performTravel with AutoMovieMotionHumanStep.prepareWalk and walkCuts, returning the prepared walk result.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

walk hands the authored route options to the Step.prepareWalk primitive, whose declareWalk and declareTimedTravel helpers only build floor targets and operation-length phases, and performTravel binds them to its module-constant AutoMovieMotionCompiler.human composition; no gait calculation remains in the template.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanGait.walk declares: Composes a walk to a floor point through performTravel with AutoMovieMotionHumanStep.prepareWalk and walkCuts, returning the prepared walk result. The public SDK feature cases in packages/motions/src/executable/cases/feature/gaitFeatures.ts ("tiptoe", "stroll", "hurry"); test/src/fixtures/e2e-template-sdk/test_sdk_motion_compose.ts ("stand", "walk", "gesture") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
