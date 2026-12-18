# src/templates/interaction/handling/AutoMovieMotionHumanToolUse.ts#AutoMovieMotionHumanToolUse.useToolPlaying

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It names the tool-use template as one `useTool` play of a chain with the supplied parameters, carrying the template identity and params for later compiler preparation.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls no helper and returns the literal `{ name: "useTool", template: useTool, params }` playing record without computing anything.
