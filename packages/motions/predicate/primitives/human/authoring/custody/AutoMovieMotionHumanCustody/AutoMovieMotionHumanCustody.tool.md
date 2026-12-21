# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.tool

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a held prop as a tool with its hand, working point and line/edge sites; the Motion compiler aims the tool for operations that consume it.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `custodyTool` record built from props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"tool, prepareCarry and loose declare wielded sites, upright carry and own-line release"` in `packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.test.ts` calls `AutoMovieMotionHumanCustody.tool`, verifies `type: "custodyTool"` and `{ prop, tip, from }`, and admits it through `AutoMovieCompiler.motion.program`. Played tool-tip alignment is exercised in tool feature cases rather than this unit test.
