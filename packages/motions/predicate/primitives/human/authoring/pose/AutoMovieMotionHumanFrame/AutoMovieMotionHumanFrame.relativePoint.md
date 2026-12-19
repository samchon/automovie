# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.relativePoint

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Converts a screenplay point, person, prop or self target into a frame target relative to the acting performer through src/internal/reference-frames/resolveRelativeHumanReferencePoint.ts#resolveRelativeHumanReferencePoint; the Motion compiler places the named frame.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanFrame.relativePoint calls resolveRelativeHumanReferencePoint, which switches on the target kind and context.subject identity to emit a site, world, offset or proportional declaration, constructing frames for the compiler rather than evaluating them.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFrame.relativePoint declares: Converts a screenplay person, prop, point or none target into a frame target relative to the acting performer through src/internal/reference-frames/resolveRelativeHumanReferencePoint.ts#resolveRelativeHumanReferencePoint. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.test.ts ("relativePoint maps screenplay targets to root-relative frame targets") calls relativePoint for the acting person, another person, a prop, a world point, performer-frame point, stature-frame point and none, checks site targets for people and props, a world transform for world points, a root offset for performer points, root stature shares for stature points, and a place ahead for none.
