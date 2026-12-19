# src/templates/activity/exercise/AutoMovieMotionHumanMat.ts#AutoMovieMotionHumanMat.benchPress

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Runs a bench press through the cached benchPressMotion composition, declaring prepare, lower, chest, press and locked phases with a Base.support body layer holding the bench and a Custody.move bar layer, returning the prepared result.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

benchPress compiles its composition once with AutoMovieMotionCompiler.human, constructs literal repetition and custody path records from authored posture options, support grip and count, and delegates the bar, back contact and arm path to the compiler; no pose, grip or bar path is computed here.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanMat.benchPress declares: Runs a bench press through the cached benchPressMotion composition, declaring prepare, lower, chest, press and locked phases with a Base.support body layer holding the bench and a Custody.move bar layer, returning the prepared result. The public SDK feature cases in packages/motions/src/executable/cases/feature/benchFeatures.ts ("bench-hip-thrust", "thrusts", "bench-press") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
