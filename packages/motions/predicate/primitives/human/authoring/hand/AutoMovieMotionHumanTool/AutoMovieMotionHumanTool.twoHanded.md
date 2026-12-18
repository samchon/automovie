# src/primitives/human/authoring/hand/AutoMovieMotionHumanTool.ts#AutoMovieMotionHumanTool.twoHanded

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns a timed `reachBoth` operation for a long tool's chop, swing, dig or rake; the Motion compiler solves both arms' paths and the leading hand's slide along the shaft.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls `src/internal/tool-use/declareHumanLongTool.ts#declareHumanLongTool`, which reads the stroke key table from `src/internal/tool-use/listHumanLongToolKeys.ts#listHumanLongToolKeys` and builds literal goals, phases and a `reachBoth` operation. The key table is authored stroke data; no body-dependent position, clearance or timing is calculated.
