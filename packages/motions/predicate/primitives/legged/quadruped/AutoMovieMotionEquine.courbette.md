# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.courbette

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an alternating legged-pose program leaping on the hind legs with forelegs folded and a forward advance; the compiler solves the leaps.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Builds the literal alternating program from authored leap count, rear 32.5 pitch, EQUINE_FOLDS turn data, stand gather and advance length and landing lists without trajectory solving.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionEquine.courbette: Returns an alternating legged-pose program leaping on the hind legs with forelegs folded and a forward advance; the compiler solves the leaps. The public SDK test `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.test.ts` ("equine act %s compiles over its authored phases", row `courbette`) exercises `AutoMovieMotionEquine.courbette` directly and asserts that equine act courbette compiles over its authored phases.
