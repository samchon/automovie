# src/templates/locomotion/airborne/AutoMovieMotionHumanAerial.ts#AutoMovieMotionHumanAerial.canopyDescent

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Flight.fall` over an airborne entry, with its opening at `deploy`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The canopy with its height, drag and inflation time and the body's drag are parameters. The compiler times the fall to the opening and the descent to first contact.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `aerial-canopy-descent` asks for `deploy`, `full` and `touchdown` in this order, for the opening at its height, for its seconds to fill and for a standing end after `land`. Ten seconds into the free fall and five seconds under the open canopy it asks how far the body falls in a second, by the terminal speeds of 60 to 90 kilograms. The test beside the file reads the clock on both sides of the inflation interval. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/locomotion/airborne/AutoMovieMotionHumanAerial.ts#AutoMovieMotionHumanAerial.jump

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It plays the one jump of the package, `jumpPlay`: a `Flight.takeoff` from both feet and a `Flight.arc` on the same launch course.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The apex, the spot, the push, the depth of the crouch with its share of the push and the arm swing are parameters. The compiler works out the launch velocity and the time in the air.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The four `aerial-jump-*` cases ask for the order of the events, for both feet off the floor and the root at the stated height at `apex` and for a standing end after `land`. `-up` asks that the hips stay over their floor point until `takeoff`, and `-to-spot` for the root over the spot at `touchdown`. `-deep-crouch` asks for the bend of both knees at the lowest and for hands that stay below the chest, and `-arms` for hands above it as the feet leave. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/locomotion/airborne/AutoMovieMotionHumanAerial.ts#AutoMovieMotionHumanAerial.salto

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It plays the one jump of the package, `jumpPlay`: a `Flight.takeoff` from both feet and a `Flight.rotate` on the same launch course.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The somersaults, twists, axis, body shape, apex, spot and push are parameters. The compiler finds when the body closes and opens.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `gymnastics-salto-front` and `gymnastics-salto-back` ask for one turn head over heels, for the head that sets off forward or back, for the tucked knees at `closed`, for the hips over the spot at `touchdown` and for a standing end. `aerial-salto-twist` asks for one turn to the left about the long axis with the head over the hips, and `aerial-salto-side` for one about the axis from front to back whose head sets off to the left. The test beside the file asks that the salto shares its launch course and leaves absorption to `land`. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/locomotion/airborne/AutoMovieMotionHumanAerial.ts#AutoMovieMotionHumanAerial.dive

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A `Flight.takeoff`, a `Flight.arc` that lands on the hands and a `Water.immersed` that stops the body under the surface.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The platform, the entry point, the water's level, the shape at entry, the line-up, the push and the stop are parameters. The line-up is taken from the end of the flight the compiler times.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `gymnastics-platform-dive` asks for `takeoff`, `lined` and `waterEntry` in this order and for the stated rise. At `waterEntry` both palms are at the surface with the head, the hips and the feet above them in turn, and at the end the hips are under the water. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/locomotion/airborne/AutoMovieMotionHumanAerial.ts#AutoMovieMotionHumanAerial.land

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Flight.land` over an airborne entry.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The surface, the feet, the recovery time and the knee bend are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `aerial-land-left-foot` and `aerial-land-right-foot` ask for the bearing foot on its ball at `touchdown`, flat at the end of the film, and a standing end. `aerial-land-on-box` asks for both feet on the box from `touchdown` on and for a root that ends as much higher. `aerial-land-deep` asks for hips that go down and come up again by most of what the stated bend of the knees takes off a leg, and for knees that never bend further. Unproven: they are written, not run. The landing publishes no instant at its lowest, so the bend itself is bounded from above only. Repair: publish that instant and ask for the bend there, then run them all when the engine is finished.

- satisfied: false
