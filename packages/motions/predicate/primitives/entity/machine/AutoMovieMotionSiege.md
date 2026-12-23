# src/primitives/entity/machine/AutoMovieMotionSiege.ts#AutoMovieMotionSiege.trebuchet

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The engine is a placed entity with winding tracks and a loaded lever, and the stone a launch from its pouch. The beam's acceleration, the instant of the launch and the stone's flight are the compiler's. Until the launch the stone hangs where it will be let go, not in the pouch; the `@todo` at `trebuchet` waits for a body that rides at a site.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The beam is wound to minus the cocked angle, because the lever counts that angle downwards. Lengths, masses and angles are repeated from the rig in `ITrebuchetMechanics`, whose `@todo` waits for a lever that reads them.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The beam is at its cocked angle when wound and at its release angle at the launch, the pin is drawn, and the stone leaves out of the pouch, flies on its own, lands on the floor and passes through an authored aim. That it rides in the pouch before is a case that is red until the engine carries it. One engine is thrown.

- satisfied: false

# src/primitives/entity/machine/AutoMovieMotionSiege.ts#AutoMovieMotionSiege.wallBreak

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The wall breaks at the projectile's `landing`, and its pieces fall or fly off at given rates. The second of the strike is read from the projectile's simulated flight. A floor that slopes can be stated and is refused by the solver today; the `@todo` at `floorPlane.Floor` waits for bodies that land, slide and rest on one.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The choice between falling and separating depends only on whether the author gave velocities.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two walls stand until their stone lands, by the second its fall takes, and break into as many pieces as they have sites. The pieces fall to their floor or fly off at the given rates, and a stone that never lands is refused.

- satisfied: true
