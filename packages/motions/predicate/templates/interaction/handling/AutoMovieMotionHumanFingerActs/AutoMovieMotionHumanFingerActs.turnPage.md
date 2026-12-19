# src/templates/interaction/handling/AutoMovieMotionHumanFingerActs.ts#AutoMovieMotionHumanFingerActs.turnPage

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a `gripDrive` on a book's `page-edge` site with a swing mechanism of the authored angle, over the approach, pageHeld, pageTurned and recover phases, decisive at `pageTurned`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/finger-acts/fingerActsTurnPage.ts#fingerActsTurnPage`, which only emits the literal grip-drive operand and binds it to the precompiled `PAGE_TURN` template. The Motion compiler solves the closing fingers, book leaf hinge and hand path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanFingerActs.turnPage: Motion template. It composes a `gripDrive` on a book's `page-edge` site with a swing mechanism of the authored angle, over the approach, pageHeld, pageTurned and recover phases, decisive at `pageTurned`. The feature cases `finger-turn-page-right` and `finger-turn-page-left` in `packages/motions/src/executable/cases/feature/fingerFeatures.ts` stage a stock book at (0, 0.8, 0.35) before an average performer. The performer stands 0.3 s, then turns a page with one hand through 150° over phases of 0.6, 0.8 and 0.5 s. The cases require `pageHeld` before `pageTurned`, the book's `page-edge` to meet that hand's grip socket within the site tolerance at `pageHeld`, the hand's grip on the book to stay open from `pageHeld` to `pageTurned`, and no grip on the book at the film's end.
