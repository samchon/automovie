# src/templates/everyday/tasks/AutoMovieMotionHumanTextile.ts#AutoMovieMotionHumanTextile.pullRope

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Composes the two-handed rope draw through src/internal/textile-actions/handleTextile.ts#handleTextile with the authored grasp, approach, hold, withdraw and the single pulled stroke marked decisive.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanTextile.pullRope forwards the authored contacts and stroke to handleTextile, which emits the paired grip and transport declarations; the Motion compiler solves the coupled hand motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanTextile.pullRope declares: Composes the two-handed rope draw through src/internal/textile-actions/handleTextile.ts#handleTextile with the authored grasp, approach, hold, withdraw and the single pulled stroke marked decisive. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
