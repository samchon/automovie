# src/primitives/outside/AutoMovieMotionForce.ts#AutoMovieMotionForce.push

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

One influence of the kind force. The answer of the body belongs to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Place, axes, force, moment, size and seconds are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Bodies of two masses go as far as the second law says. A force on a body with joints is not tested. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false

# src/primitives/outside/AutoMovieMotionForce.ts#AutoMovieMotionForce.jolt

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

One influence of the kind impulse at one moment.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Place, axes and momentum are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A free body goes on with the momentum over its mass. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false

# src/primitives/outside/AutoMovieMotionForce.ts#AutoMovieMotionForce.pull

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

One influence of the kind tie.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Ends, way, length, stretch, damping and strength are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A body falls freely until the line is tight, and the line never gets longer. A line that stretches, runs over something or breaks is not tested. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false

# src/primitives/outside/AutoMovieMotionForce.ts#AutoMovieMotionForce.immerse

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

One influence of the kind fluid.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Surface, density, viscosity, flow and bodies are parameters. No fluid has a name here.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A body of the density of the fluid stays where it is. A flow and a body at the surface are not tested. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false

# src/primitives/outside/AutoMovieMotionForce.ts#AutoMovieMotionForce.draw

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

One influence of the kind field.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Direction, size and bodies are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two masses go equally far. A central field is not tested. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false
