# src/templates/interaction/grappling/AutoMovieMotionHumanGrappling.ts#AutoMovieMotionHumanGrappling.grab

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes the touch template for a one-hand palm squeeze on a partner's collar, arm or clothing, fixing head count to one and the palm effector; the touch helper declares reach, closure/grip and return layers.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `AutoMovieMotionHumanTouch.touch` with literal params (`effector: "palm"`, `kind: "squeeze"`, `count: 1`) and does no calculation; the Motion compiler solves the reach, palm contact and closing grip.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanGrappling.grab: Motion template. It composes the touch template for a one-hand palm squeeze on a partner's collar, arm or clothing, fixing head count to one and the palm effector; the touch helper declares reach, closure/grip and return layers. The feature case `grappling-grab` in `packages/motions/src/executable/cases/feature/grapplingFeatures.ts` stands `a` 0.45 m before `b`, face to face, and plays `grab` with the right hand on `b`'s left shoulder while `b` stands. It requires `ready`, `strokeEnd` and `relax` in that order, and `a`'s right palm to meet `b`'s left shoulder within the region tolerance at `ready`.
