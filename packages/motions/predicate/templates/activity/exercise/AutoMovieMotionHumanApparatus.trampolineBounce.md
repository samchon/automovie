# src/templates/activity/exercise/AutoMovieMotionHumanApparatus.ts#AutoMovieMotionHumanApparatus.trampolineBounce

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Bounces on a trampoline through apparatusTrampolineBounce, which builds repeated AutoMovieMotionHumanFlight.takeoff and arc operations into the bed and finishes with Flight.land over the authored count and phases to return the prepared result.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

apparatusTrampolineBounce maps authored bed, stiffness, keep, push, apex, count and seconds data into literal spring, rebound, takeoff, arc and landing declarations and compiles through prepareBuiltinMotion; the compiler computes bounce timing, contact and flight.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The public SDK test `trampolineBounce publishes ordered flights and keeps both feet on the bed` in `packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanApparatus.test.ts` drives two bounces on a staged bed and expects ordered takeoff, apex and touchdown cues, terminal both-foot bearing on the bed prop, a stanceFoot recovery cut and an end refusal for a truncated seconds; the compiler currently stops at `phases[0].length.operation: the compiler has no law that times "flightTakeoff" yet`.
