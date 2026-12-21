# src/templates/activity/exercise/AutoMovieMotionHumanApparatus.ts#AutoMovieMotionHumanApparatus.trampolineBounce

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Bounces on a trampoline through apparatusTrampolineBounce, which builds repeated AutoMovieMotionHumanFlight.takeoff and arc operations into the bed and finishes with Flight.land over the authored count and phases to return the prepared result.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

apparatusTrampolineBounce maps authored bed, stiffness, keep, push, apex, count and seconds data into literal spring, rebound, takeoff, arc and landing declarations and binds them to its human motion law declaration compiled by `compiler.motion.prepare`; the compiler computes bounce timing, contact and flight.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanApparatus.trampolineBounce` bounces repeatedly on a staged bed, builds to the authored apex, and settles both feet on the bed before `relax` while truncated seconds is refused on end; its test `trampolineBounce publishes ordered flights and keeps both feet on the bed` in `packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanApparatus.test.ts` specifies decisive `relax` at the authored seconds, the takeoff0/apex0/touchdown0/takeoff1/apex1/touchdown1 cue order before the end, terminal prop supports for both feet on the bed, the stanceFoot recovery cut and the truncated-seconds refusal on axis `end`.
