# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.turnFastenerPlaying

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It names the fastener-turn template as one `turnFastener` play of a chain with the supplied parameters for later compiler preparation.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls no helper and returns the literal `{ name: "turnFastener", template: turnFastener, params }` record, computing nothing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanUtensilTasks.turnFastenerPlaying` keeps its promise: Motion template. It names the fastener-turn template as one `turnFastener` play of a chain with the supplied parameters for later compiler preparation. The namespace SDK cases in `packages/motions/src/executable/cases/feature/utensilFeatures.ts` (utensil-snip) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
