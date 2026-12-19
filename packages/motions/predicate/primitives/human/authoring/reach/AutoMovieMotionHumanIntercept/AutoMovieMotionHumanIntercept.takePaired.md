# src/primitives/human/authoring/reach/AutoMovieMotionHumanIntercept.ts#AutoMovieMotionHumanIntercept.takePaired

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a catch between both palms with `caught` and `secured` events; the Motion compiler solves the paired hand contact and prop momentum.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It invokes no helper and returns the `intercept` operation with the literal `{ type: "palms" }` receiver.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanIntercept.takePaired catches a prop in flight between both palms and keeps it. The public SDK test "takePaired keeps a passed ball between both palms from the contact on" in `packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanIntercept.test.ts` checks this. A partner 2.5 m opposite chest-passes a ball with a 0.42 s flight, and the receiver's catch, timed by `solve`, meets it. The test requires four things:

- the passer's `release` comes before `caught`, which comes before `secured`;
- at `secured`, the passer's right hand no longer touches the ball;
- at `secured`, both of the receiver's hands touch the ball;
- the play keeps the bounds every motion keeps, and two plays give the same poses.

The test does not measure whether the ball lies between the two palms, or whether the hands still hold it after `secured`. The test fails until the compiler gains an operation-length law and a service for `intercept` (#5396).
