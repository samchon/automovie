# src/templates/activity/exercise/AutoMovieMotionHumanApparatus.ts#AutoMovieMotionHumanApparatus.hold

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Settles onto two fixed gymnastics contacts and retains them through apparatusHold, which builds the authored apparatus support contacts and compiles approach, supported and held phases to return the prepared hold.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

apparatusHold reads the cited APPARATUS_SUPPORT data for effector, kind, ends and cuts, packs the authored left and right targets and optional preference into a Base.support declaration and compiles via prepareBuiltinMotion; the compiler resolves the supported pose and contacts.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanApparatus.hold declares: Settles onto two fixed gymnastics contacts and retains them through apparatusHold, which builds the authored apparatus support contacts and compiles approach, supported and held phases to return the prepared hold. The public SDK feature cases in packages/motions/src/executable/cases/feature/apparatusFeatures.ts ("apparatus-hold-bar", "hold", "apparatus-ring-hang") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
