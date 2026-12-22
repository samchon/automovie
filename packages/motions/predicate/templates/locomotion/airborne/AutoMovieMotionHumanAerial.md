# src/templates/locomotion/airborne/AutoMovieMotionHumanAerial.ts#AutoMovieMotionHumanAerial.canopyDescent

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Flight.fall` over an airborne entry, with its opening at `deploy`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The canopy with its height, drag and inflation time and the body's drag are parameters. The compiler times the fall to the opening and the descent to first contact.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `aerial-canopy-descent` asks for `deploy`, `full` and `touchdown` in this order and for a standing end after `land`. The speeds of the descent are not asked. The test beside the file reads the clock on both sides of the inflation interval.

# src/templates/locomotion/airborne/AutoMovieMotionHumanAerial.ts#AutoMovieMotionHumanAerial.jump

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A `Flight.takeoff` from both feet and a `Flight.arc` on the same launch course.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The apex, the spot, the push, the crouch and the arm swing are parameters. The compiler works out the launch velocity and the time in the air.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `aerial-jump-up` asks that the hips stay over their floor point until `takeoff`, and `aerial-jump-to-spot` for the root over the spot at `touchdown`. Both and `aerial-jump-deep-crouch` ask for the order of the two events and a standing end after `land`. The height of the apex is not asked.

# src/templates/locomotion/airborne/AutoMovieMotionHumanAerial.ts#AutoMovieMotionHumanAerial.salto

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A `Flight.takeoff` from both feet and a `Flight.rotate` on the same launch course.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The somersaults, twists, axis, body shape, apex, spot and push are parameters. The compiler finds when the body closes and opens.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `gymnastics-salto-front` and `gymnastics-salto-back` ask for `takeoff` before `touchdown` and for the hips over the spot at `touchdown`. They refuse until a tuck shape is supplied, and the turns are not counted. The test beside the file asks that the salto shares its launch course and leaves absorption to `land`.

# src/templates/locomotion/airborne/AutoMovieMotionHumanAerial.ts#AutoMovieMotionHumanAerial.dive

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A `Flight.takeoff`, a `Flight.arc` that lands on the hands and a `Water.immersed` that stops the body under the surface.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The platform, the entry point, the water's level, the shape at entry, the line-up, the push and the stop are parameters. The line-up is taken from the end of the flight the compiler times.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `gymnastics-platform-dive` asks for `takeoff`, `lined` and `waterEntry` in this order. That the hands enter first has to be asked by a further promise.

# src/templates/locomotion/airborne/AutoMovieMotionHumanAerial.ts#AutoMovieMotionHumanAerial.land

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Flight.land` over an airborne entry.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The surface, the feet, the recovery time and the knee bend are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `aerial-land-left-foot` and `aerial-land-right-foot` ask for the bearing foot on its ball at `touchdown`, flat at the end of the film, and a standing end.
