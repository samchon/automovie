# src/templates/activity/striking/AutoMovieMotionHumanStageFight.ts#AutoMovieMotionHumanStageFight.stagePalmStrike

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a staged palm-heel punch stopping at 0.85 of reach through Strike.punch; the compiler solves the punch, feint cutoff and support.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Adds literal technique palmHeel, hand rear and feint 0.85 overrides to the authored params before calling Strike.punch, without computing the stop pose.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStageFight.stagePalmStrike: Composes a staged palm-heel punch stopping at 0.85 of reach through Strike.punch; the compiler solves the punch, feint cutoff and support. The feature case `stagefight-stage-palm-strike` in `packages/motions/src/executable/cases/feature/stageFightFeatures.ts` drives it at the sternum of a partner 0.9 m ahead and requires the right palm to stay more than the site tolerance from the sternum from `launch` to `recovered`, so the strike stops short; the contract fixes the stop as a 0.85 share of the delivery the compiler solves, not as a distance, so the case asserts only that the palm never touches.
