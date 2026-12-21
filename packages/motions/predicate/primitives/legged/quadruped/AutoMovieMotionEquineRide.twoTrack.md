# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.twoTrack

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Apply the authored signed heading through the facing window.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionEquineRide.twoTrack` returns `{ type: 'facing', ...window, heading: toward === 'left' ? -angle : angle }` directly without computing diagonal crossover footfalls or trunk yaw locally.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test `equine ride twoTrack compiles the angled body through its window` in `AutoMovieMotionEquineRide.test.ts` attaches `twoTrack({ ...WINDOW, toward: 'left', angle: 15 })` to a walking horse and verifies positive compiled duration.
