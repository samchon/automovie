# src/primitives/human/perform/AutoMovieMotionHumanObject.ts#AutoMovieMotionHumanObject.articulateSite

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It resolves a prop's explicit site reader or the site reader supplied by its articulation provider; the Motion compiler's film service selects the reader for articulated props.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls `src/internal/motion-compiler/film/readObjectArticulateSite.ts#readObjectArticulateSite`, which solely reads `prop.articulateSite ?? prop.articulate?.site`. No transform, pose or geometry is computed.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanObject.articulateSite` keeps its promise: Motion primitive. It resolves a prop's explicit site reader or the site reader supplied by its articulation provider; the Motion compiler's film service selects the reader for articulated props. The namespace SDK cases in `packages/motions/src/executable/cases/feature/apparatusFeatures.ts` (apparatus-swing-*) and `packages/motions/src/executable/cases/feature/archeryFeatures.ts` (archery-loose) and `packages/motions/src/executable/cases/feature/armWrestleFeatures.ts` (social-arm-wrestle-*-wins) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
