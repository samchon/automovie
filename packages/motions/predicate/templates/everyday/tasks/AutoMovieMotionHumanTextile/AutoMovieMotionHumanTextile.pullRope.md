# src/templates/everyday/tasks/AutoMovieMotionHumanTextile.ts#AutoMovieMotionHumanTextile.pullRope

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Composes the two-handed rope draw through src/internal/textile-actions/handleTextile.ts#handleTextile with the authored grasp, approach, hold, withdraw and the single pulled stroke marked decisive.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanTextile.pullRope forwards the authored contacts and stroke to handleTextile, which emits the paired grip and transport declarations; the Motion compiler solves the coupled hand motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The public SDK test `draws a rope from its two material particles without taking the root` in `packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTextile.test.ts` stages a soft cord with two particles and drives `AutoMovieMotionHumanTextile.pullRope` expecting grasped/pulled/released cues, no rigid hold taken, two hand material grips on the authored particles and a rigid prop refused; the compiler currently stops at `target: a material particle has no named grip site`.
