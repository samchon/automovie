# src/templates/activity/striking/AutoMovieMotionHumanStageFight.ts#AutoMovieMotionHumanStageFight.stagePalmStrike

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a staged palm-heel punch stopping at 0.85 of reach through Strike.punch; the compiler solves the punch, feint cutoff and support.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Adds literal technique palmHeel, hand rear and feint 0.85 overrides to the authored params before calling Strike.punch, without computing the stop pose.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanStageFight.stagePalmStrike` keeps its promise: Composes a staged palm-heel punch stopping at 0.85 of reach through Strike.punch; the compiler solves the punch, feint cutoff and support. The namespace SDK cases in `packages/motions/src/executable/cases/feature/stageFightFeatures.ts` (stageFightFeatures) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
