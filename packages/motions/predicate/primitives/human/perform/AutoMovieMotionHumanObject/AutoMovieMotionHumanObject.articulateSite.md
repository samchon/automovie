# src/primitives/human/perform/AutoMovieMotionHumanObject.ts#AutoMovieMotionHumanObject.articulateSite

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It resolves a prop's explicit site reader or the site reader supplied by its articulation provider; the Motion compiler's film service selects the reader for articulated props.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls `src/internal/motion-compiler/film/readObjectArticulateSite.ts#readObjectArticulateSite`, which solely reads `prop.articulateSite ?? prop.articulate?.site`. No transform, pose or geometry is computed.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanObject.articulateSite: Motion primitive. It resolves a prop's explicit site reader or the site reader supplied by its articulation provider; the Motion compiler's film service selects the reader for articulated props. The public SDK test `packages/motions/src/primitives/human/perform/AutoMovieMotionHumanObject.test.ts` ("object articulateSite selects the explicit reader before the articulation site") exercises `AutoMovieMotionHumanObject.articulateSite` directly and asserts that object articulateSite selects the explicit reader before the articulation site.
