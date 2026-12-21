# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.startle

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Drop and draw back in place.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionEquine.startle` delegates directly to `shift` with `{ x: 0, y: -props.drop, z: -props.back }`, negating only the two authored displacement coordinates while the compiler resolves limb compression.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test suite `AutoMovieMotionEquine.test.ts` compiles `startle` in `EQUINE_ACTS` as a `leggedAct` and verifies in the trunk-displacement test that `drop: 0.05, back: 0.06` displaces the trunk to `{ x: 0, y: -0.05, z: -0.06 }` within `SITE`.
