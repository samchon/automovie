# src/templates/cannon/AutoMovieMotionHumanCannon.ts#AutoMovieMotionHumanCannon.ram

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the held rammer head's insertion down the muzzle and withdrawal; the compiler solves the bore stroke and contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Calls bore with the literal rammer head choice, which fills default tip, socket and withdraw fields before delegating to Affordance.operate without reading the bore.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanCannon.ram` keeps its promise: Composes the held rammer head's insertion down the muzzle and withdrawal; the compiler solves the bore stroke and contact. The SDK case `cannon-ram` in `packages/motions/src/templates/cannon/AutoMovieMotionHumanCannon.test.ts` exercises the held staff's rammer head meeting the muzzle at `strokeStart`, the bore stroke and return order and hold, and the shared motion bounds of joint limits, clearance, continuity and determinism.
