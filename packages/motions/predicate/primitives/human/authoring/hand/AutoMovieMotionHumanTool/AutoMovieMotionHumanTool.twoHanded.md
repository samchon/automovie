# src/primitives/human/authoring/hand/AutoMovieMotionHumanTool.ts#AutoMovieMotionHumanTool.twoHanded

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns a timed `reachBoth` operation for a long tool's chop, swing, dig or rake; the Motion compiler solves both arms' paths and the leading hand's slide along the shaft.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Each authored key gives one phase, a target for the held tool and a grip station along the shaft. Both arms reference the same instant. The compiler resolves the shaft and poses.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two public SDK tests in `packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanTool.test.ts` — `"twoHanded chops an axe taken up in the trailing hand down onto the block at every contact, the leading hand on the shaft as it lands, for either trailing hand and any body"` and `"twoHanded lands each stroke's face on its work, throws a dug load toward its mark, pulls a rake back, and retracts over its relax or holds the worked pose at zero"` — exercise `AutoMovieMotionHumanTool.twoHanded` through `AutoMovieCompiler.motion.prepare`.
