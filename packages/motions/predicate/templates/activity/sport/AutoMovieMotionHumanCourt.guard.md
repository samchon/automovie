# src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.guard

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the defender's travel along a gap from the attacker toward the protected point, gaze at the sternum and optional raised contest arm; the compiler solves the guarding gait and contacts.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playCourtGuard, which writes literal part shares, the default guard reaction range, proportional line and contest arm targets, without computing guard positions.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanCourt.guard` keeps its promise: Composes the defender's travel along a gap from the attacker toward the protected point, gaze at the sternum and optional raised contest arm; the compiler solves the guarding gait and contacts. The SDK cases in `packages/motions/src/executable/cases/feature/archeryFeatures.ts` (archery-loose) and `packages/motions/src/executable/cases/feature/armWrestleFeatures.ts` (social-arm-wrestle-*-wins) and `packages/motions/src/executable/cases/feature/bringFeatures.ts` (handling-bring-needle-tips) exercise this declaration through the compiled template paths that use it, including the shared motion bounds of joint limits, clearance, continuity and determinism.
