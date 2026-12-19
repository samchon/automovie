# src/templates/activity/exercise/AutoMovieMotionHumanApparatus.ts#AutoMovieMotionHumanApparatus.ropeSwing

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Swings from a rope, releases and lands through apparatusRopeSwing, combining AutoMovieMotionHumanBase.swing, a carried AutoMovieMotionHumanFlight.arc and Flight.land over swing, release and land phases to return the prepared result.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

apparatusRopeSwing only packages authored anchor, rope, landing, release and seconds data into literal grip, swing, arc, landing and phase declarations and compiles through prepareBuiltinMotion; the compiler computes swing velocity, release flight and touchdown.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The public SDK test `ropeSwing releases both grips at the authored second and lands on both feet` in `packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanApparatus.test.ts` drives `AutoMovieMotionHumanApparatus.ropeSwing` from a hanging entry with an anchor, a vertical rope bar, a landing frame and authored release and seconds, expecting release and relax cues on the authored clock, both hand grips ending at release, both foot plants, a stanceFoot landing cut and an end refusal for a landing before release; the compiler currently stops at `end: the pendulum's crossings need an action ending at the swing boundary`.
