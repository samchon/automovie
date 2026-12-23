# src/primitives/affordance/AutoMovieMotionHumanAffordance.ts#AutoMovieMotionHumanAffordance.openDoor

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The grip of `followHandle` on a site of the door. The outcome is a hand that takes the handle and goes with it while the scene swings the leaf; a hand that swings it is declared with `operate`. The compiler solves the arm and the lean or step it may need.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The door, the handle, the hand and the instant the hold ends are parameters, and any act may cut in. An absent reach time asks the compiler for one from the distance and the handle.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

On two bodies the hand stays on the handle for the whole hold while the leaf stands or swings twelve degrees, and the reach takes the stated seconds. The left hand, a swing the arm cannot follow and the aimed reach are not played.

- satisfied: false

# src/primitives/affordance/AutoMovieMotionHumanAffordance.ts#AutoMovieMotionHumanAffordance.operate

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Either a `gripDrive` of a mechanism, or a held tip put into a socket: a `reachArm` in and out with `custodyCarry`, or a `custodyPlace` that leaves it there. The compiler solves the hand along the mechanism or the socket.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The target, the mechanism, the socket, the depth, the number of strokes, the last straight stretch, the outcome and the times are parameters, and any act may cut in once the hand lets go. An absent reach or stroke time asks the compiler, an absent way back takes the length of the way in, and an absent number of strokes is one.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A press, a turn, a slide and a swing are played on one body: the hand meets the part and goes as far as the part moves. An insertion, its strokes and its times are compared in the declaration only.

- satisfied: false

# src/primitives/affordance/AutoMovieMotionHumanAffordance.ts#AutoMovieMotionHumanAffordance.followHandle

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

One `gripOn` on a named site over the entered body, read live, so that the hand goes wherever the carrier takes the handle. The compiler solves the arm and the lean or step it may need.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The handle, the hand and the times are parameters. Nothing is taken into custody.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

It is played as the opening of a door, and the declaration for a left hand on a cart's rail is compared. No left hand follows a carrier in a film here.

- satisfied: false
