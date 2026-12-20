# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.walk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Walk through the authored floor points and arrive facing the requested heading. Bind one travel operation as the base and as the source of phase duration.

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Kinematics resolves the route, footfalls, heading and elapsed time. The declaration only names the operation and the interruption windows.

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Walk through the authored floor points and arrive facing the requested heading. The public SDK feature cases in packages/motions/src/executable/cases/feature/gaitFeatures.ts ("tiptoe", "stroll", "hurry"); test/src/fixtures/e2e-template-sdk/test_sdk_motion_compose.ts ("stand", "walk", "gesture") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
