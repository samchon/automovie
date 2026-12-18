# src/primitives/human/authoring/variation/AutoMovieMotionHumanSecondary.ts#AutoMovieMotionHumanSecondary.breath

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Declares or refuses a breathing layer through src/internal/motion-compiler/film/layers/admitBreathLayer.ts#admitBreathLayer for the authored resting rate and exertion bouts; the Motion compiler admits the layer.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanSecondary.breath delegates directly to the Motion compiler's admitBreathLayer service and computes no breath rhythm or bout scaling itself.
