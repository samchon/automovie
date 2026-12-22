# src/primitives/entity/machine/AutoMovieMotionCannon.ts#AutoMovieMotionCannon.recoil

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The shot's momentum, the braking travel, the laid elevation and an optional run-up are separate travels of one standing gun. How fast the carriage starts back and when it stops belongs to the compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The run-up goes from the end of the recoil travel to zero, which are the author's own two places, and it may be tied to `recoilEnd` without knowing the second.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two tests play it. A carriage twice as heavy must take twice as long to stop, and a run-up set half a second after the recoil has to begin exactly then. The gun crew's part is not covered.

# src/primitives/entity/machine/AutoMovieMotionCannon.ts#AutoMovieMotionCannon.shot

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A round ball leaves the gun's muzzle site at the firing instant and meets one level plane. Its arc, bounces and roll are the solver's.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The calibre is halved because a shape is given by its radius.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The cannon suite fires a slow and a fast ball and asks for a longer way from the fast one and for no ball under the ground. There is no case with a target.
