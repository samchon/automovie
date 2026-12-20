# src/templates/interaction/handling/AutoMovieMotionHumanFingerActs.ts#AutoMovieMotionHumanFingerActs.turnPage

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The hand grips page-edge and turns the attached hinge through the signed angle from pageHeld to pageTurned before releasing it.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanFingerActs.turnPage binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanFingerActs.turnPage: Motion template. It composes a `gripDrive` on a book's `page-edge` site with a swing mechanism of the authored angle, over the approach, pageHeld, pageTurned and recover phases, decisive at `pageTurned`. The feature cases `finger-turn-page-right` and `finger-turn-page-left` in `packages/motions/src/executable/cases/feature/fingerFeatures.ts` stage a stock book at (0, 0.8, 0.35) before an average performer. The performer stands 0.3 s, then turns a page with one hand through 150° over phases of 0.6, 0.8 and 0.5 s. The cases require `pageHeld` before `pageTurned`, the book's `page-edge` to meet that hand's grip socket within the site tolerance at `pageHeld`, the hand's grip on the book to stay open from `pageHeld` to `pageTurned`, and no grip on the book at the film's end.
