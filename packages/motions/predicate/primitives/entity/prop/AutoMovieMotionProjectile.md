# src/primitives/entity/prop/AutoMovieMotionProjectile.ts#AutoMovieMotionProjectile.bound

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A round body, its launch and the planes it may meet are listed. The bounces, the slip and the rolling are simulated by the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The launch is wrapped in a list of one body and otherwise untouched.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Three balls of different size, speed and restitution bounce as high as they keep of their speed, never sink into the floor, roll on and come to lie on it, and an end before the start is refused.

- satisfied: true

# src/primitives/entity/prop/AutoMovieMotionProjectile.ts#AutoMovieMotionProjectile.stick

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A shaft with its length and the depth it goes in is sent at named targets and, if wanted, the ground. Which one it strikes, and when, is found by the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The ground becomes a level plane at the author's height, called `ground`. Nothing else is composed.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Shafts of two lengths fly forward, further when faster, strike the first target or the ground, name it, stand in it as deep as asked and stay. A depth greater than the shaft is refused.

- satisfied: true
