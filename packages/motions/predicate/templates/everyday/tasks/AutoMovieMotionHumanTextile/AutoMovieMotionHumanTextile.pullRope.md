# src/templates/everyday/tasks/AutoMovieMotionHumanTextile.ts#AutoMovieMotionHumanTextile.pullRope

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Composes the two-handed rope draw through src/internal/textile-actions/handleTextile.ts#handleTextile with the authored grasp, approach, hold, withdraw and the single pulled stroke marked decisive.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanTextile.pullRope forwards the authored contacts and stroke to handleTextile, which emits the paired grip and transport declarations; the Motion compiler solves the coupled hand motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanTextile.pullRope` draws a soft rope by two named material particles through its pull stroke and releases after `pulled` without taking the rope as a rigid hold, refusing a rigid prop; its test `draws a rope from its two material particles without taking the root` in `packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTextile.test.ts` specifies grasped/pulled/released cues, two hand material grips on particles 0 and 4, zero rigid holds and the rigid-prop refusal, while recording the compiler diagnostic `target: a material particle has no named grip site`.
