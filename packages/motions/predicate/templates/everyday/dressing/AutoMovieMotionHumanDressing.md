# src/templates/everyday/dressing/AutoMovieMotionHumanDressing.ts#AutoMovieMotionHumanDressing.fasten

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Hand.fasten` over the entered base takes the pull or the button, drives it and lets go. The seconds of the approach and of the return are measured by `Reach.travel` in the compiler.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The fastener, its direction, the steady place and the seconds of the stroke are parameters. Without a named hand the rule for the performer's dominant hand picks it, and without an authored approach or return the compiler times that reach. The template works out neither.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `dress-button-close`, `dress-button-open`, `dress-zip-close` and `dress-zip-open` ask for the stroke before the release and for the right hand on the placket between them. The zip cases also ask for a slider that travels its full stroke, less the rigid tolerance. The steady place of the other hand and the seconds of a measured approach are not asked.

# src/templates/everyday/dressing/AutoMovieMotionHumanDressing.ts#AutoMovieMotionHumanDressing.separatingZip

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Hand.separatingZip` over the entered base owns the insertion pin, both sliders and the pinches of both hands. The template names the instants for closing or for opening.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The geometry of the zipper, the direction and the four lengths are parameters. No constant stands in the template.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `dress-separating-zip-close` asks for `pinHeld`, `pinSeated` and `zipClosed` in order. The opening is not played by a feature case. Such a case has to ask for the pull before the extraction and for a pin outside its box at the end.
