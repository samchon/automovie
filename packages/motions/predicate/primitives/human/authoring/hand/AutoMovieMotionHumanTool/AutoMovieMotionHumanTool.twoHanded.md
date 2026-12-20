# src/primitives/human/authoring/hand/AutoMovieMotionHumanTool.ts#AutoMovieMotionHumanTool.twoHanded

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns a timed `reachBoth` operation for a long tool's chop, swing, dig or rake; the Motion compiler solves both arms' paths and the leading hand's slide along the shaft.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Each authored key gives one phase, a target for the held tool and a grip station along the shaft. Both arms reference the same instant. The compiler resolves the shaft and poses.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanTool.twoHanded: Motion primitive. It returns a timed `reachBoth` operation for a long tool's chop, swing, dig or rake; the Motion compiler solves both arms' paths and the leading hand's slide along the shaft. The public SDK test `packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanTool.test.ts` ("tool twoHanded declares both arms and the timed strokes") exercises `AutoMovieMotionHumanTool.twoHanded` directly and asserts that tool twoHanded declares both arms and the timed strokes.
