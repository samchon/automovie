# src/templates/interaction/handling/AutoMovieMotionHumanToolUse.ts#AutoMovieMotionHumanToolUse.useToolPlaying

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It names the tool-use template as one `useTool` play of a chain with the supplied parameters, carrying the template identity and params for later compiler preparation.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls no helper and returns the literal `{ name: "useTool", template: useTool, params }` playing record without computing anything.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanToolUse.useToolPlaying: Motion template. It names the tool-use template as one `useTool` play of a chain with the supplied parameters, carrying the template identity and params for later compiler preparation. The feature cases `tool-hammer`, `tool-saw`, `tool-stir` and `tool-screwdriver` in `packages/motions/src/executable/cases/feature/toolFeatures.ts` play the work as the chain step `useToolPlaying` returns, after a stand and a pickup of the tool from the bench. They require the step's `contact1` through `contact4` events, with the tool's `face` meeting the work within the site tolerance at each, and the right hand gripping the tool at `contact1`. So the playing plays the tool-use template with its params.
