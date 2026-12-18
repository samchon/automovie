# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.relativePoint

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Converts a screenplay point, person, prop or self target into a frame target relative to the acting performer through src/internal/reference-frames/resolveRelativeHumanReferencePoint.ts#resolveRelativeHumanReferencePoint; the Motion compiler places the named frame.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanFrame.relativePoint calls resolveRelativeHumanReferencePoint, which switches on the target kind and context.subject identity to emit a site, world, offset or proportional declaration, constructing frames for the compiler rather than evaluating them.
