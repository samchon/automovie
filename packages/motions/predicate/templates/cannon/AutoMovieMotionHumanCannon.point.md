# src/templates/cannon/AutoMovieMotionHumanCannon.ts#AutoMovieMotionHumanCannon.point

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes gun laying by either driving the elevating `screw` with a gripping `turn` mechanism through `AutoMovieMotionHumanAffordance.operate` or holding the trail `handspike` with a live `reachArm` contact through the authored `hold`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Maps the authored `elevate` turn degrees or `traverse` hold seconds, site override and hand onto pure affordance or reach-arm declaration data; the compiler computes approach durations, screw articulation and hand contact.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The runtime cases `cannon-point-elevate` and `cannon-point-traverse` in `packages/motions/src/templates/cannon/AutoMovieMotionHumanCannon.test.ts` compile both `AutoMovieMotionHumanCannon.point` kinds through `AutoMovieCompiler` and check `ready`, `strokeEnd` and `relax` order plus right-hand contact with the gun from `ready` to `strokeEnd`.
