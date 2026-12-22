# src/primitives/entity/machine/AutoMovieMotionSiege.ts#AutoMovieMotionSiege.trebuchet

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The engine is a placed entity with winding tracks and a loaded lever, and the stone a launch from its pouch. The beam's acceleration, the instant of the launch and the stone's flight are the compiler's.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The beam is wound to minus the cocked angle, because the lever counts that angle downwards. All lengths and masses go to the lever as they are.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A full throw is played, and it has to publish `launch` and later `landing`. Where the stone lands is not compared with any source.

# src/primitives/entity/machine/AutoMovieMotionSiege.ts#AutoMovieMotionSiege.wallBreak

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The wall breaks at the projectile's `landing`, and its pieces fall or fly off at given rates. The second of the strike is read from the projectile's simulated flight.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The choice between falling and separating depends only on whether the author gave velocities.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test throws a projectile at a wall and counts two pieces. How they lie afterwards is left open.
