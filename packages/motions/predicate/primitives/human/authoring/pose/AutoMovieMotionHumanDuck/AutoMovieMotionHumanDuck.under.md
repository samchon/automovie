# src/primitives/human/authoring/pose/AutoMovieMotionHumanDuck.ts#AutoMovieMotionHumanDuck.under

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionHumanPartKeepClear declaration { type: "keepClear" } for clearance of crown, forehead and headBack under an edge between the named instants; the Motion compiler checks and keeps that gap.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanDuck.under builds the literal keepClear declaration with the edge converted to a surface obstacle frame and the authored margin, start and end; no clearance is measured in the primitive.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanDuck.under declares: Returns a keepClear declaration keeping the crown, forehead and headBack the authored margin below an obstacle edge over the authored start-to-end interval and recovering after it. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanDuck.test.ts ("under keeps the crown, forehead and headBack the authored margin below an edge and recovers") compiles keepClear on a fixture body under a world edge, checks the regions, gap and surface obstacle, checks all three regions stay at least the margin below the edge within 0.02 m during the pass, are above it before, recover within 0.01 m at the motion end, and repeat deterministically.
