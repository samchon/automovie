# src/primitives/human/authoring/pose/AutoMovieMotionHumanDuck.ts#AutoMovieMotionHumanDuck.under

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionHumanPartKeepClear declaration { type: "keepClear" } for clearance of crown, forehead and headBack under an edge between the named instants; the Motion compiler checks and keeps that gap.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanDuck.under builds the literal keepClear declaration with the edge converted to a surface obstacle frame and the authored margin, start and end; no clearance is measured in the primitive.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"under declares a keepClear operation over head regions, admits in a program and refuses preparation as service"` in `packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanDuck.test.ts` verifies `AutoMovieMotionHumanDuck.under` admits through `AutoMovieCompiler.motion.program` and is refused as `service` during `motion.prepare`.
