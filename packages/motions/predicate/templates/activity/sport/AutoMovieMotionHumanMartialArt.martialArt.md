# src/templates/activity/sport/AutoMovieMotionHumanMartialArt.ts#AutoMovieMotionHumanMartialArt.martialArt

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the selected martial-art form with its stance, weight shifts, turns and arm places over ordered phases from quiet standing; the compiler solves the pose and movement.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playMartialArt, which selects the authored form data and generates literal beat names, phase ranges, weight share arithmetic and arm turn operand declarations from the cited tables, without computing the form.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanMartialArt.martialArt` keeps its promise: Composes the selected martial-art form with its stance, weight shifts, turns and arm places over ordered phases from quiet standing; the compiler solves the pose and movement. The SDK test coverage in `packages/motions/src/executable/cases/feature/martialArtFeatures.ts` (martial-tai-chi-push) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
