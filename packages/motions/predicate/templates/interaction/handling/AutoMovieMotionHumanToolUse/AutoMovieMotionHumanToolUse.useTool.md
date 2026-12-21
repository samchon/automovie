# src/templates/interaction/handling/AutoMovieMotionHumanToolUse.ts#AutoMovieMotionHumanToolUse.useTool

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Template `AutoMovieMotionHumanToolUse.useTool` composes `AutoMovieMotionHumanCustody.tool`, `AutoMovieMotionHumanCustody.prepareCarry` and `AutoMovieMotionHumanTool.cycles(props).operation` as a chained `work` group over an `entered` base, timed by `cycles(props).clock` and decisive at `ready`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Function `AutoMovieMotionHumanToolUse.useTool` binds only `side`, `prop` and the clock/operation pair returned by `AutoMovieMotionHumanTool.cycles(props)`; stroke waypoints, contact timing and grip kinematics belong to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Tool feature cases and `AutoMovieMotionHumanToolUse.test.ts` (via `useToolPlaying` forwarding to `useTool`) verify the `custodyTool`, `custodyCarry` and three-cycle `reachArm` `between` stroke from `near` to `far` on the left hand.