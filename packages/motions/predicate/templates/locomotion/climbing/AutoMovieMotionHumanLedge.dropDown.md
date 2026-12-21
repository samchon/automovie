# src/templates/locomotion/climbing/AutoMovieMotionHumanLedge.ts#AutoMovieMotionHumanLedge.dropDown

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Delegates to `AutoMovieMotionHumanLadderTreeClimb.dropFromBranch` with `dropDown` action and policy identity, composing `AutoMovieMotionHumanFlight.fall` and `AutoMovieMotionHumanFlight.land` from an entered hanging base.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanLedge.dropDown` delegates to `AutoMovieMotionHumanLadderTreeClimb.dropFromBranch(props)` and overrides only `name: 'dropDown'` and `policy.family: 'dropDown'`, adding zero local kinematics or fall timing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanLedge.test.ts verifies the `dropDown` identity, hanging entry requirement and public compiler program admission.
