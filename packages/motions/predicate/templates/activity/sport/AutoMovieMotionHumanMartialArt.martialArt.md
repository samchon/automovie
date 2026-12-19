# src/templates/activity/sport/AutoMovieMotionHumanMartialArt.ts#AutoMovieMotionHumanMartialArt.martialArt

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the selected martial-art form with its stance, weight shifts, turns and arm places over ordered phases from quiet standing; the compiler solves the pose and movement.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playMartialArt, which selects the authored form data and generates literal beat names, phase ranges, weight share arithmetic and arm turn operand declarations from the cited tables, without computing the form.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanMartialArt.martialArt: Composes the selected martial-art form with its stance, weight shifts, turns and arm places over ordered phases from quiet standing; the compiler solves the pose and movement. It promises that one foot steps into the form's stance by `ready`, the arms take the form's places over it, and the foot steps back from `relax`. The feature cases in `packages/motions/src/executable/cases/feature/martialArtFeatures.ts` require `ready` before `relax` for `martial-horse-stance`, `martial-choku-zuki` and `martial-tai-chi-push`, the tai chi push's `stroke` between them, and in the horse stance both lower legs flexed at least 15 degrees from `ready` to `relax`, so the hips stay sunk over bent knees.
