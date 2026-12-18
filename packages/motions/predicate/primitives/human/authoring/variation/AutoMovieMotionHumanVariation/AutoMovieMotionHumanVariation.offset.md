# src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.offset

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns a scattered target declaration { type: "scattered", of, scatter: { type: "deviation", ...props } } when given a frame target, or settles the offset through src/internal/motion-compiler/variation/varyOffset.ts#varyOffset for the occurrence.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanVariation.offset branches on whether its first argument carries a target type: it emits the literal deviation scatter declaration or calls the Motion compiler's varyOffset service; deviation bounds and seeded offsets are evaluated only in the compiler.
