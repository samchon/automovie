# src/primitives/legged/quadruped/AutoMovieMotionEquineGait.ts#AutoMovieMotionEquineGait.gaits

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Primitive `AutoMovieMotionEquineGait.gaits` assembles the four-gait (`walk`, `trot`, `canter`, `gallop`) `IAutoMovieGaitTable` declaration pairing the Robilliard, Pfau and Wilson (2007) timing tables and Hildebrand touchdown phases with the author's poses, transition rules, reference height and hysteresis for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function returns a plain table literal joining static measured constants (`WALK`, `TROT`, `CANTER`, `GALLOP`, `PHASES`) and `AutoMovieMotionQuadrupedGait.LIMBS` with the caller's `pose`, `changes`, `reference`, `follow`, `hysteresis` and optional `scaling`; it interpolates no speeds, schedules no transitions and solves no footfalls.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Tests in `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineGait.test.ts` build a multi-gait table with `AutoMovieMotionEquineGait.gaits`, plan an accelerating trajectory from 1.6 to 8 m/s through `AutoMovieMotionLegged.plan` to verify `gait:walk-trot`, `gait:trot-canter` and `gait:canter-gallop` transition instants, and drive the horse rig through a steady 8 m/s gallop via `AutoMovieMotionLegged.move`.
