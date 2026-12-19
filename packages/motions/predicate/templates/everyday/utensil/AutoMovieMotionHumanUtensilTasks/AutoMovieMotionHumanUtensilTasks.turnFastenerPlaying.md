# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.turnFastenerPlaying

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It names the fastener-turn template as one `turnFastener` play of a chain with the supplied parameters for later compiler preparation.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls no helper and returns the literal `{ name: "turnFastener", template: turnFastener, params }` record, computing nothing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanUtensilTasks.turnFastenerPlaying: Motion template. It names the fastener-turn template as one `turnFastener` play of a chain with the supplied parameters for later compiler preparation. The public SDK test `packages/motions/src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.remaining.test.ts` ("utensil turnFastenerPlaying names the turn fastener play and keeps its parameters") exercises `AutoMovieMotionHumanUtensilTasks.turnFastenerPlaying` directly and asserts that utensil turnFastenerPlaying names the turn fastener play and keeps its parameters.
