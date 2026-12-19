# src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.rollerSkate

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes left and right push phases with a coast and a runner glide carrying live strokes and crouch through CARRIED_GLIDE; the compiler solves skating along the route.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Maps authored leftPush, rightPush, coast and route values into literal phase and runner glide records with cue names, without computing stride or path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanVehicleRiding.rollerSkate: Composes left and right push phases with a coast and a runner glide carrying live strokes and crouch through CARRIED_GLIDE; the compiler solves skating along the route. The public SDK test `packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.test.ts` ("vehicle riding rollerSkate refuses unstaged skate runners") exercises `AutoMovieMotionHumanVehicleRiding.rollerSkate` directly and asserts that vehicle riding rollerSkate refuses unstaged skate runners.
