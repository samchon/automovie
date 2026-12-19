# src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.rollerSkate

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes left and right push phases with a coast and a runner glide carrying live strokes and crouch through CARRIED_GLIDE; the compiler solves skating along the route.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Maps authored leftPush, rightPush, coast and route values into literal phase and runner glide records with cue names, without computing stride or path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanVehicleRiding.rollerSkate` keeps its promise: Composes left and right push phases with a coast and a runner glide carrying live strokes and crouch through CARRIED_GLIDE; the compiler solves skating along the route. The namespace SDK cases in `packages/motions/src/executable/cases/feature/rideFeatures.ts` (ride-motorcycle-seated) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
