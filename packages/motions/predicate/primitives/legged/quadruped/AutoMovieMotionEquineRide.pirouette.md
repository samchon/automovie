# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.pirouette

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Pivot on the named inside hind hoof.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionEquineRide.pirouette` returns `{ type: 'facing', ...window, heading: { pivot: `${side}Hind` } }` directly, leaving pivot-foot contact and turning step trajectories to the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test `equine ride pirouette compiles its pivot figure on the gait` in `AutoMovieMotionEquineRide.test.ts` attaches `pirouette({ ...WINDOW, side: 'left' })` to a walking horse and verifies positive compiled duration.
