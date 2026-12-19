# src/templates/activity/exercise/AutoMovieMotionHumanWorkout.ts#AutoMovieMotionHumanWorkout.jumpRope

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Skips a staged rope through skipRope, which declares turn, dip, takeoff, ropeUnder, landed, absorbed and release phases, footPlaces contacts, rope gripOn limbs and rotation drive keys for performLayered and returns the prepared result.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

skipRope divides the authored period and flight into literal phase lengths, builds drive key angles by multiples of 360 from authored count, uses Grip.on grips and binds them through performLayered to one of its module-constant compiled compositions; the compiler computes hops, rope clearance and grip motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanWorkout.jumpRope declares: Skips a staged rope through skipRope, which declares turn, dip, takeoff, ropeUnder, landed, absorbed and release phases, footPlaces contacts, rope gripOn limbs and rotation drive keys for performLayered and returns the prepared result. The public SDK feature cases in packages/motions/src/executable/cases/feature/conditioningMachineFeatures.ts ("machine-cycling", "ride", "machine-rowing") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
