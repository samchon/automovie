# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.coast

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares drifting weightlessly between optional push-off and catch instants as a coast operation with authored push, catch and spin options for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body emits the literal coast declaration from props unchanged and invokes no helper or physics calculation; the compiler owns drift motion and transitions.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.coast declares: It declares drifting weightlessly between optional push-off and catch instants as a coast operation with authored push, catch and spin options for the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts ("coast drifts weightlessly with its authored spin") exercises AutoMovieMotionHumanBase.coast through AutoMovieMotionCompiler.human from an airborne entry with its authored spin and expects a compiled airborne drift that preserves the airborne base; the compiler currently refuses the operand because it has no service for coast yet.
