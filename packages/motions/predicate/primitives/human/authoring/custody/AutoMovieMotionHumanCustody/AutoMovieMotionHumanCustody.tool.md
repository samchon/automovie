# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.tool

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a held prop as a tool with its hand, working point and line/edge sites; the Motion compiler aims the tool for operations that consume it.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `custodyTool` record built from props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The public SDK test `packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.test.ts` ("tool names the held prop's working sites in the hand that holds it ...") compiles a chisel named as a tool in the left and in the right hand. It checks that the compiled motion wields it from the holding hand with the named working sites, and the refusals of a free hand, of a prop no hand holds and of an undeclared site.
