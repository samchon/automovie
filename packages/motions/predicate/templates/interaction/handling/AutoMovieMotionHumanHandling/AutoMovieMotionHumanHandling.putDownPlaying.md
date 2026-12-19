# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.putDownPlaying

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It names the put-down template as one `putDown` play of a chain with the supplied parameters; the chain carries the template identity and params for later compiler preparation.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls no helper and returns a literal `{ name, template, params }` playing descriptor without computing anything.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanHandling.putDownPlaying` keeps its promise: Motion template. It names the put-down template as one `putDown` play of a chain with the supplied parameters; the chain carries the template identity and params for later compiler preparation. The SDK cases in `packages/motions/src/executable/cases/feature/dogPartnerFeatures.ts` (scene-dog-partner-touch) and `packages/motions/src/executable/cases/feature/propCueFeatures.ts` (scene-prop-cue-fall, scene-mounted-prop-display) and `packages/motions/src/executable/cases/feature/sceneFeatures.ts` (scene-clear-mug, scene-look-back-planted) exercise this declaration through the compiled template paths that use it, including the shared motion bounds of joint limits, clearance, continuity and determinism.
