# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.shoulderIn

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Align the outside hind hoof behind the inside forehoof.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionEquineRide.shoulderIn` returns a `facing` literal setting `heading: { effector: side === 'left' ? 'rightHind' : 'leftHind', behind: `${side}Fore` }`, leaving lateral bend and track alignment to the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test `equine ride shoulderIn compiles the shoulder-in facing figure` in `AutoMovieMotionEquineRide.test.ts` attaches `shoulderIn({ ...WINDOW, side: 'left' })` to a walking horse and verifies positive compiled duration.
