# src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.rollerSkate

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes left and right push phases with a coast and a runner glide carrying live strokes and crouch through CARRIED_GLIDE; the compiler solves skating along the route.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Maps authored leftPush, rightPush, coast and route values into literal phase and runner glide records with cue names, without computing stride or path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanVehicleRiding.rollerSkate: Composes left and right push phases with a coast and a runner glide carrying live strokes and crouch through CARRIED_GLIDE; the compiler solves skating along the route. The public SDK test `packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.test.ts` ("vehicle riding rollerSkate refuses unstaged skate runners") calls `AutoMovieMotionHumanVehicleRiding.rollerSkate` with the feet on the `leftRunner` and `rightRunner` sites of prop `skates` along a path 1 m ahead at 2 m/s, its params cast past the type, in the `humanTemplateFixture` context, which stages an average performer and a partner standing 0.52 m ahead but no prop, and asserts that the result is refused with a finding whose path is not empty. It does not check which parameter the refusal names. No case skates on staged runners, so the skating itself is unmeasured.
