# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.campOut

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a keyed stand declaration with both hind hooves 0.2 m behind and tail raised 40 degrees; the compiler fits the camp-out posture.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Maps the two hind limb names to literal rest-frame reaches and a tail turn record, then calls declareEquineAct without solving the pose.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionEquine.campOut: Returns a keyed stand declaration with both hind hooves 0.2 m behind and tail raised 40 degrees; the compiler fits the camp-out posture. The public SDK test `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.test.ts` ("equine act %s compiles over its authored phases", row `campOut`) exercises `AutoMovieMotionEquine.campOut` directly and asserts that equine act campOut compiles over its authored phases.
