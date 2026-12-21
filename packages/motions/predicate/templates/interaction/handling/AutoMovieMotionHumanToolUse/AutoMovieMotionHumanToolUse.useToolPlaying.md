# src/templates/interaction/handling/AutoMovieMotionHumanToolUse.ts#AutoMovieMotionHumanToolUse.useToolPlaying

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Template `AutoMovieMotionHumanToolUse.useToolPlaying` returns `useTool(props)` directly so a performer chain receives the same entered-base `custodyTool`, `custodyCarry` and `Tool.cycles` play.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Function `AutoMovieMotionHumanToolUse.useToolPlaying` is a one-line forwarder to `useTool(props)` with no local math, timing logic, or geometry lookup.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The test `'the saw stays in the left grip and follows both authored ends of the cut'` in `AutoMovieMotionHumanToolUse.test.ts` calls `AutoMovieMotionHumanToolUse.useToolPlaying` directly and asserts the `custodyTool`, `custodyCarry`, `reachArm` stroke endpoints, count `3` and `contact` events.