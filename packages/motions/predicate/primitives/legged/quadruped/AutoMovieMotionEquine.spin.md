# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.spin

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Name the turning supports and the hoof transfer order.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionEquine.spin` picks inside/outside side names from the sign of `props.degrees` and passes one `stand` key carrying `heading` (`degrees`, `round`, `about` supports, four-hoof `steps`) to `AutoMovieMotionLegged.keyed`, leaving multi-step turning kinematics to the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test suite `AutoMovieMotionEquine.test.ts` compiles `spin` in `EQUINE_ACTS` as a `leggedAct` and verifies in the trunk-turn test that `+30` and `-15` degree spins about the haunches rotate the trunk heading by the requested degrees within `ANGLE` tolerance.
