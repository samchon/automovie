# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.putDownPlaying

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A chain-ready placement uses the same site, grip and opening interval as putDown.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanHandling.putDownPlaying binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanHandling.putDownPlaying: Motion template. It names the put-down template as one `putDown` play of a chain with the supplied parameters; the chain carries the template identity and params for later compiler preparation. The feature cases `handling-put-down-right` and `handling-put-down-left` in `packages/motions/src/executable/cases/feature/handlingFeatures.ts` play the set-down of a carton at the table-top mark (0.2, 0.8, 0.45) as the step `putDownPlaying` returns. They require that step's events under the action name `putDown`: `placed` after the pickup's `gripClosed` and before `release`, the grip open until `placed`, and none at the film's end. So the playing names the action `putDown` and plays the put-down template with its params.
