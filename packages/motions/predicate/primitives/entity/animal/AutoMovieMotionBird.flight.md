# src/primitives/entity/animal/AutoMovieMotionBird.ts#AutoMovieMotionBird.flight

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a winged entity movement with the authored flight legs and limits; the compiler solves the airborne path and wing strokes.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Calls bindWings after packing props.course as a flight course literal; it derives no path, attitude or stroke value.
