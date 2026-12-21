# src/templates/locomotion/climbing/AutoMovieMotionHumanLadderTreeClimb.ts#AutoMovieMotionHumanLadderTreeClimb.dropFromBranch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Requires an entered hanging base and composes `AutoMovieMotionHumanFlight.fall` from `release` to `land` with a two-foot `AutoMovieMotionHumanFlight.land` from `land` to `arrive` over the authored hold and recovery durations.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanLadderTreeClimb.dropFromBranch` binds `holdSeconds`, `recover`, `Flight.fall` and two-foot `Flight.land` under `family: 'dropFromBranch'`, letting the compiler compute gravity fall time and touchdown mechanics.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanLadderTreeClimb.test.ts verifies the hanging entry requirement, operation-timed fall span, authored recovery phase and public compiler program admission.
