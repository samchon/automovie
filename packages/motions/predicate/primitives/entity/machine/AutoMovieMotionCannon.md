# src/primitives/entity/machine/AutoMovieMotionCannon.ts#AutoMovieMotionCannon.recoil

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The shot's momentum, the braking travel, the laid elevation and an optional run-up are separate travels of one standing gun. How fast the carriage starts back and when it stops belongs to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The run-up goes from the end of the recoil travel to zero, which are the author's own two places, and it may be tied to `recoilEnd` without knowing the second.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A carriage twice as heavy takes twice as long to stop, and a run-up set half a second after the recoil begins exactly then.

- satisfied: true

# src/primitives/entity/machine/AutoMovieMotionCannon.ts#AutoMovieMotionCannon.shot

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A round ball leaves the gun's muzzle site at the firing instant and meets the ground. Its arc, bounces and roll are the solver's. A floor that slopes can be stated and is refused by the solver today; the `@todo` at `floorPlane.Floor` waits for bodies that land, slide and rest on one.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The calibre is halved because a shape is given by its radius.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A fast ball goes further than a slow one and neither passes below the ground. The case on ground that slopes is red until the solver takes it.

- satisfied: false
