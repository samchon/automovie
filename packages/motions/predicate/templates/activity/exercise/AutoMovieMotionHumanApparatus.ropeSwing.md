# src/templates/activity/exercise/AutoMovieMotionHumanApparatus.ts#AutoMovieMotionHumanApparatus.ropeSwing

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Swings from a rope, releases and lands through apparatusRopeSwing, combining AutoMovieMotionHumanBase.swing, a carried AutoMovieMotionHumanFlight.arc and Flight.land over swing, release and land phases to return the prepared result.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

apparatusRopeSwing only packages authored anchor, rope, landing, release and seconds data into literal grip, swing, arc, landing and phase declarations and binds them to its human motion law declaration compiled by `compiler.motion.prepare`; the compiler computes swing velocity, release flight and touchdown.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanApparatus.ropeSwing` swings from an entered rope anchor, releases both grips at the authored release, flies with the carried velocity and lands on both feet before `relax`; its test `ropeSwing releases both grips at the authored second and lands on both feet` in `packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanApparatus.test.ts` specifies release/relax cues, grip and plant contacts, the stanceFoot landing cut and an early-landing end refusal, while recording the compiler diagnostic `end: the pendulum's crossings need an action ending at the swing boundary`.
