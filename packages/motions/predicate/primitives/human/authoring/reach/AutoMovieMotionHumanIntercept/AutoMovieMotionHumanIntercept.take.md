# src/primitives/human/authoring/reach/AutoMovieMotionHumanIntercept.ts#AutoMovieMotionHumanIntercept.take

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a one-handed catch of a prop in flight with `caught` and `secured` events; the Motion compiler solves the hand contact and momentum transfer.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper; it splits `side` from the props and writes the literal `{ type: "grip", side }` receiver inside an `intercept` declaration.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanIntercept.take catches a prop in flight with the stated hand and keeps it. The public SDK test "take closes the stated hand on a passed ball as it arrives and keeps it, with either hand" in `packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanIntercept.test.ts` checks this. A partner 2.5 m opposite chest-passes a ball with a 0.42 s flight. The receiver's catch, timed by `solve`, meets the ball 0.42 s after the launch, once with the right hand and once with the left. The test requires four things:

- the passer's `release` comes before `caught`, which comes before `secured`;
- at `secured`, the passer's right hand no longer touches the ball;
- at `secured`, the stated hand touches the ball;
- the play keeps the bounds every motion keeps, and two plays give the same poses.

The test does not measure whether the touching hand closes in a grip, or whether it still holds the ball after `secured`. The test fails until the compiler gains an operation-length law and a service for `intercept` (#5396).
