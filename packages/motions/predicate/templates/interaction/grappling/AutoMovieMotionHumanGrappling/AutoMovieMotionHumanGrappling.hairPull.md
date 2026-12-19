# src/templates/interaction/grappling/AutoMovieMotionHumanGrappling.ts#AutoMovieMotionHumanGrappling.hairPull

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes the touch template for a one-hand fingertips squeeze on a partner's crown, temple or nape, fixing one squeeze count and the fingertips effector; the touch helper declares the reach, contact and return layers.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `AutoMovieMotionHumanTouch.touch` with literal `effector: "fingertips"`, `kind: "squeeze"`, `count: 1` params and computes nothing; the Motion compiler solves the reach and finger contact.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanGrappling.hairPull: Motion template. It composes the touch template for a one-hand fingertips squeeze on a partner's crown, temple or nape, fixing one squeeze count and the fingertips effector; the touch helper declares the reach, contact and return layers. The concrete case `grappling-hairPull` in `packages/motions/src/executable/cases/feature/grapplingFeatures.ts` exercises `AutoMovieMotionHumanGrappling.hairPull` through the public motion composition.
