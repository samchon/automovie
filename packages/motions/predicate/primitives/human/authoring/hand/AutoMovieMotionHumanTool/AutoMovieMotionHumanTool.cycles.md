# src/primitives/human/authoring/hand/AutoMovieMotionHumanTool.ts#AutoMovieMotionHumanTool.cycles

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns a timed `reachArm` operation whose clock opens the tool's work and return; the Motion compiler plans the repeated stroke and reports each cycle contact.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls `src/internal/tool-use/declareHumanToolClock.ts#declareHumanToolClock` and `src/internal/tool-use/declareHumanToolArm.ts#declareHumanToolArm`; both build declarations through `src/internal/tool-use/declareHumanToolStroke.ts#declareHumanToolStroke`, which selects literal stroke data and relative targets, and `src/internal/tool-use/faceHumanToolWork.ts#faceHumanToolWork`, which attaches authored pitch data. No pose or fit is computed here.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanTool.cycles` keeps its promise: Motion primitive. It returns a timed `reachArm` operation whose clock opens the tool's work and return; the Motion compiler plans the repeated stroke and reports each cycle contact. The tool promise is exercised through the held-tool SDK cases `tool-hammer`, `tool-saw`, `tool-stir` and `tool-screwdriver` in `src/executable/cases/feature/toolFeatures.ts`.
