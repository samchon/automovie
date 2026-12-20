# src/templates/locomotion/airborne/AutoMovieMotionHumanAerial.ts#AutoMovieMotionHumanAerial.jump

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A two-foot push and arc share the support-relative course. The flight determines touchdown. A separate landing absorbs the incoming velocity.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanAerial.jump binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A two-foot push and arc share the support-relative course. The flight determines touchdown. A separate landing absorbs the incoming velocity. The public SDK feature cases in packages/motions/src/executable/cases/feature/aerialFeatures.ts ("land", "aerial-jump-up", "jump") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
