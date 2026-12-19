# src/templates/interaction/handling/AutoMovieMotionHumanFingerActs.ts#AutoMovieMotionHumanFingerActs.turnPage

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a `gripDrive` on a book's `page-edge` site with a swing mechanism of the authored angle, over the approach, pageHeld, pageTurned and recover phases, decisive at `pageTurned`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/finger-acts/fingerActsTurnPage.ts#fingerActsTurnPage`, which only emits the literal grip-drive operand and binds it to the precompiled `PAGE_TURN` template. The Motion compiler solves the closing fingers, book leaf hinge and hand path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanFingerActs.turnPage` keeps its promise: Motion template. It composes a `gripDrive` on a book's `page-edge` site with a swing mechanism of the authored angle, over the approach, pageHeld, pageTurned and recover phases, decisive at `pageTurned`. The SDK test coverage in `packages/motions/src/executable/cases/feature/fingerFeatures.ts` (finger-turn-page-*) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
