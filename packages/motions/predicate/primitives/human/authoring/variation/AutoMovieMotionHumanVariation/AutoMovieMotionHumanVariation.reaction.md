# src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.reaction

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an IAutoMovieMotionHumanQuantityReaction declaration { type: "latency", ...props } or settles the reaction latency through src/internal/motion-compiler/variation/varyReaction.ts#varyReaction for the occurrence.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanVariation.reaction builds the literal latency declaration or calls the Motion compiler's varyReaction service; sense, repeat and seeded latency are evaluated only in the compiler.
