# src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.ts#AutoMovieMotionHumanTrunk.lean

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an IAutoMovieMotionHumanPartTrunkLean declaration { type: "trunkLean", props } or prepares it through src/internal/motion-compiler/reach/trunk/prepareTrunkLean.ts#prepareTrunkLean; the Motion compiler leans the trunk over planted feet.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanTrunk.lean either emits the literal trunkLean declaration or forwards to the Motion compiler's prepareTrunkLean service; lean angles and within-reach goals are evaluated only by the compiler.
