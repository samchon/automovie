# src/templates/everyday/tasks/AutoMovieMotionHumanTextile.ts#AutoMovieMotionHumanTextile.shakeSheet

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Composes the sheet open, snap and catch strokes through src/internal/textile-actions/handleTextile.ts#handleTextile with the authored course, events opened, snapped and caught and decisive snapped.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanTextile.shakeSheet calls handleTextile to declare both grips, the three stroke transports and release events from its parameters; the Motion compiler solves the hand paths and timing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The public SDK test `opens, snaps and catches a sheet on its three authored keys` in `packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTextile.test.ts` drives `AutoMovieMotionHumanTextile.shakeSheet` across open, snap and catch keys, expecting opened/snapped/caught/released times at 0.5, 0.75, 1 and 1.25 s and a slower snap lengthening the phrase; the compiler currently stops at `target: a material particle has no named grip site`.
