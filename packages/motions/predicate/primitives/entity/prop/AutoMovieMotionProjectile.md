# src/primitives/entity/prop/AutoMovieMotionProjectile.ts#AutoMovieMotionProjectile.bound

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A round body, its launch and the planes it may meet are listed. The bounces, the slip and the rolling are simulated by the compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The launch is wrapped in a list of one body and otherwise untouched.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A ball is launched over a floor: it may not sink more than a millimetre into it and has to have rolled on after four seconds. The cannon's shot and the trebuchet's stone are declared through it.

# src/primitives/entity/prop/AutoMovieMotionProjectile.ts#AutoMovieMotionProjectile.stick

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A shaft with its length and the depth it goes in is sent at named targets and, if wanted, the ground. Which one it strikes, and when, is found by the compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The ground becomes a level plane at the author's height, called `ground`. Nothing else is composed.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A shot shaft must strike the ground, publish `impact:ground` and stay put from then on. The archery template declares its arrow this way.
