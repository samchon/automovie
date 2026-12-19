# src/templates/activity/exercise/AutoMovieMotionHumanWorkout.ts#AutoMovieMotionHumanWorkout.deadHang

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Holds a dead hang through apparatusHold with the bar apparatus, composing the authored grip sites into approach, supported and held phases and a Base.support for the compiler before returning the prepared hang.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

deadHang forwards the authored hold context and literal bar apparatus name to apparatusHold, which reads cited APPARATUS_SUPPORT data, builds the support declaration and binds it to its module-constant AutoMovieMotionCompiler.human composition; no grip point, arm shape or hang pose is calculated here.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanWorkout.deadHang declares: Holds a dead hang through apparatusHold with the bar apparatus, composing the authored grip sites into approach, supported and held phases and a Base.support for the compiler before returning the prepared hang. The public SDK feature cases in packages/motions/src/executable/cases/feature/apparatusFeatures.ts ("apparatus-hold-bar", "hold", "apparatus-ring-hang") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
