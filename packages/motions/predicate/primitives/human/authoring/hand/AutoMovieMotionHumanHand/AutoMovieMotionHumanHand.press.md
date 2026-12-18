# src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.press

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares one fingertip pressing a target with a travel and optional drive; the Motion compiler solves the digit stroke and optional target articulation.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls `src/internal/hand/declareHumanPress.ts#declareHumanPress` with one key entry; that helper only wraps the given digit, target, travel and drive into a `pressSites` contact list with the supplied instants.
