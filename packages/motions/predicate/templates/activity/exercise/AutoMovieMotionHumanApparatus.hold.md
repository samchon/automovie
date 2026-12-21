# src/templates/activity/exercise/AutoMovieMotionHumanApparatus.ts#AutoMovieMotionHumanApparatus.hold

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Settles onto two fixed gymnastics contacts and retains them through apparatusHold, which builds the authored apparatus support contacts and compiles approach, supported and held phases to return the prepared hold.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

apparatusHold reads the cited APPARATUS_SUPPORT data for effector, kind, ends and cuts, packs the authored left and right targets and optional preference into a Base.support declaration and binds it to its human motion law declaration compiled by `compiler.motion.prepare`; the compiler resolves the supported pose and contacts.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanApparatus.hold` takes the apparatus with both hands at `supported` and keeps them to `held`, hanging. The case `apparatus-hold-bar` in `packages/motions/src/executable/cases/feature/apparatusFeatures.ts` plays it on a gym bar after a pull-up that stays hung and promises `supported` before `held` at least the authored 2 s apart, both hands gripping the bar throughout and a hanging base at the end.
