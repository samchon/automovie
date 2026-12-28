# src/primitives/outside/AutoMovieMotionForce.ts#AutoMovieMotionForce.push

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the place, the axes, the force, an optional moment and size, and the duration, and leaves the answer of the body to the compiler (`AutoMovieMotionForce.ts:41-55`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

One declared force influence with the authored values; nothing is computed. `act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionForce.test.ts` plays `push` through the public SDK covering force and duration on two masses, `moment`, time-varying `size`, non-world (body-frame) `in` axes, and `lasts: null`. `AutoMovieMotionForce.manner.test.ts` verifies impossible world-frame placement findings and manner play (seed repeat, distinct seeds, required events, outside-`of` preservation).

- satisfied: true

# src/primitives/outside/AutoMovieMotionForce.ts#AutoMovieMotionForce.jolt

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the place, the axes and the momentum at one moment, with an optional angular part (`AutoMovieMotionForce.ts:68-88`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

One declared impulse with the authored values; nothing is computed. `act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionForce.test.ts` plays `jolt` through the public SDK covering linear impulse on a free box, angular `moment`, non-world (body-frame) `in` axes, and an impulse deflecting a hanging loose cord. `AutoMovieMotionForce.manner.test.ts` verifies impossible world-frame placement findings and manner play (seed repeat, distinct seeds, required events, outside-`of` preservation).

- satisfied: true

# src/primitives/outside/AutoMovieMotionForce.ts#AutoMovieMotionForce.pull

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the two ends, what the line runs over, its length, stretch, damping, breaking and duration (`AutoMovieMotionForce.ts:97-113`). The tension is left to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

One declared tie with the authored values; absent options stay absent. `act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionForce.test.ts` plays `pull` through the public SDK covering inextensible ties, finite elastic `stretch`, `damping`, `breaks` under overload, finite `lasts`, and redirected tension `over` a pulley frame. `AutoMovieMotionForce.manner.test.ts` verifies impossible short-line findings and manner play (seed repeat, distinct seeds, required events, outside-`of` preservation). Two options are passed but their effect is not observed: the `bungee` assertions bound only the depth at 0.9 s and do not depend on `damping`, and the pulley assertion `x < 1.9` at 1.1 s also holds for a direct line of the same length without `over`, which turns taut at x = 1.73.

- satisfied: false

# src/primitives/outside/AutoMovieMotionForce.ts#AutoMovieMotionForce.immerse

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the whole fluid of the influence as the author gives it and its duration (`AutoMovieMotionForce.ts:126-130`). Buoyancy and drag are left to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The fluid is spread into one declared law; nothing is computed. `act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionForce.test.ts` plays `immerse` through the public SDK covering buoyancy at matching density, Gerstner `waves`, `shear`, `gusts`, `size`, `viscosity`, finite `lasts`, and fluid drag deflecting a hanging loose cord. `AutoMovieMotionForce.manner.test.ts` verifies impossible fixed-body findings and manner play (seed repeat, distinct seeds, required events, outside-`of` preservation). The wind case asserts only that the leaf moved and the cord was deflected, so no case observes the effect of `shear`, `gusts` or `viscosity`.

- satisfied: false

# src/primitives/outside/AutoMovieMotionForce.ts#AutoMovieMotionForce.draw

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the whole field of the influence as the author gives it and its duration (`AutoMovieMotionForce.ts:143-145`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The field is spread into one declared law; nothing is computed. `act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionForce.test.ts` plays `draw` through the public SDK covering an even field on two masses, `central` pull, time-varying `size`, non-world `in` frame axes, and finite `lasts`. `AutoMovieMotionForce.manner.test.ts` verifies impossible fixed-body findings and manner play (seed repeat, distinct seeds, required events, outside-`of` preservation).

- satisfied: true
