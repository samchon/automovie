# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.walk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Walk through the authored floor points and arrive facing the requested heading. Bind one travel operation as the base and as the source of phase duration.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanGait.walk` forwards `AutoMovieMotionHumanStep.prepareWalk(props)` unmodified to `travel` under the `walk` family, binding one `travel` base operand whose compiler-resolved duration drives the single `travel` phase.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Walk through the authored floor points and arrive facing the requested heading. The public SDK feature cases in packages/motions/src/executable/cases/feature/gaitFeatures.ts ("tiptoe", "stroll", "hurry"); test/src/fixtures/e2e-template-sdk/test_sdk_motion_compose.ts ("stand", "walk", "gesture") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
