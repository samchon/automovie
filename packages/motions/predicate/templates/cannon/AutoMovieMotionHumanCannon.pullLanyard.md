# src/templates/cannon/AutoMovieMotionHumanCannon.ts#AutoMovieMotionHumanCannon.pullLanyard

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Declares the firing pull through `AutoMovieMotionHumanAffordance.operate` as a gripping `slide` drive on the gun's `lanyard` toggle from entry to the authored `travel` or the joint's `forwardStop`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Passes the authored gun, lanyard site, hand, optional slide distance, manner and balance straight into the affordance drive declaration without supplying a hardcoded friction-primer wire travel or solving slider motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The runtime case `cannon-pull-lanyard` in `packages/motions/src/templates/cannon/AutoMovieMotionHumanCannon.test.ts` compiles `AutoMovieMotionHumanCannon.pullLanyard` through `AutoMovieCompiler` and checks `ready`, `strokeEnd` and `relax` order alongside right-hand contact with the gun across `ready` through `strokeEnd`.
