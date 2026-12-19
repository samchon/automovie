# src/templates/cannon/AutoMovieMotionHumanCannon.ts#AutoMovieMotionHumanCannon.ram

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the held rammer head's insertion down the muzzle and withdrawal; the compiler solves the bore stroke and contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Calls bore with the literal rammer head choice, which fills default tip, socket and withdraw fields before delegating to Affordance.operate without reading the bore.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCannon.ram: Composes the held rammer head's insertion down the muzzle and withdrawal; the compiler solves the bore stroke and contact. The public SDK test `packages/motions/src/templates/cannon/AutoMovieMotionHumanCannon.test.ts` ("cannon-${kind}", kind `ram`) exercises `AutoMovieMotionHumanCannon.ram` through the compiled cannon feature case.
