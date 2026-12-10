# src/film/AutoMovieEngineStage.ts#AutoMovieEngineStage.stageScene

## @evidence contracts/development/common.md#meaningful-documentation

The stage operation checks placements against the script and returns either the lowered scene and persistent mount/support bindings or located constraints. Warnings describe admitted staging concerns in the same result.

## @evidence contracts/development/implementation.md#principled-implementation

Each admission check collects a named constraint before any scene artifact is returned. The final partition preserves order within errors and warnings. Errors prevent scene construction and warning-only input can produce its scene.

## @evidence contracts/development/implementation.md#efficient-algorithms

Each admission step writes to one collector. Camera checks resolve each addressed target in the authored placement lists. The final partition reads each finding once, and scene lowering runs only when no error prevents realization.
