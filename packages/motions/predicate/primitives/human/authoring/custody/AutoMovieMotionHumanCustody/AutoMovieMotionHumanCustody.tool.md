# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.tool

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a held prop as a tool with its hand, working point and line/edge sites; the Motion compiler aims the tool for operations that consume it.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `custodyTool` record built from props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanCustody.tool: Motion primitive. It declares a held prop as a tool with its hand, working point and line/edge sites; the Motion compiler aims the tool for operations that consume it. The public SDK test `packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.test.ts` ("custody tool keeps the prop, hand and working point") exercises `AutoMovieMotionHumanCustody.tool` directly and asserts that custody tool keeps the prop, hand and working point.
