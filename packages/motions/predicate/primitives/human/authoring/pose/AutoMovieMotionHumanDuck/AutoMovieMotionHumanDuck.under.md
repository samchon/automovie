# src/primitives/human/authoring/pose/AutoMovieMotionHumanDuck.ts#AutoMovieMotionHumanDuck.under

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionHumanPartKeepClear declaration { type: "keepClear" } for clearance of crown, forehead and headBack under an edge between the named instants; the Motion compiler checks and keeps that gap.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanDuck.under builds the literal keepClear declaration with the edge converted to a surface obstacle frame and the authored margin, start and end; no clearance is measured in the primitive.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanDuck.under declares: Returns the IAutoMovieMotionHumanPartKeepClear declaration { type: "keepClear" } for clearance of crown, forehead and headBack under an edge between the named instants; the Motion compiler checks and keeps that gap. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
