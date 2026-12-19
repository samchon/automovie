# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.putDownPlaying

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It names the put-down template as one `putDown` play of a chain with the supplied parameters; the chain carries the template identity and params for later compiler preparation.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls no helper and returns a literal `{ name, template, params }` playing descriptor without computing anything.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanHandling.putDownPlaying: Motion template. It names the put-down template as one `putDown` play of a chain with the supplied parameters; the chain carries the template identity and params for later compiler preparation. The concrete case `handling-grasp-m-average` in `packages/motions/src/executable/cases/handlingCases.ts` exercises `AutoMovieMotionHumanHandling.putDownPlaying` through the public motion composition.
