# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.tool

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a held prop as a tool with its hand, working point and line/edge sites; the Motion compiler aims the tool for operations that consume it.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `custodyTool` record built from props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanCustody.tool` keeps its promise: Motion primitive. It declares a held prop as a tool with its hand, working point and line/edge sites; the Motion compiler aims the tool for operations that consume it. The namespace SDK cases in `packages/motions/src/executable/cases/feature/custodyFeatures.ts` (custody-bend-pole-beyond-its-length) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
