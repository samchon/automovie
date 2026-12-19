# src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.offset

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns a scattered target declaration { type: "scattered", of, scatter: { type: "deviation", ...props } } when given a frame target, or settles the offset through src/internal/motion-compiler/variation/varyOffset.ts#varyOffset for the occurrence.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanVariation.offset branches on whether its first argument carries a target type: it emits the literal deviation scatter declaration or calls the Motion compiler's varyOffset service; deviation bounds and seeded offsets are evaluated only in the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanVariation.offset returns a scattered deviation target declaration for a frame target or settles a seeded offset for an occurrence. The public SDK test 'draws a seeded offset within its bound, at zero deviation and refusing invalid scales' in packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.test.ts verifies the offset stays within its bound, vanishes at zero deviation, repeats deterministically and refuses invalid scales.
