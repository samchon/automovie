# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.settle

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares settling from the entry posture into a posture expressed in a live frame as a settle operation carrying the authored target posture, live frame, via points and window for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It wraps the supplied props in the literal settle declaration and invokes no helper or frame calculation; the compiler evaluates the live frame and settles the pose.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.settle declares: It declares settling from the entry posture into a posture expressed in a live frame as a settle operation carrying the authored target posture, live frame, via points and window for the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts ("settle reaches a posture expressed in a live world frame") exercises AutoMovieMotionHumanBase.settle through AutoMovieMotionCompiler.human with a target posture offset in a live world frame, expecting the compiled root to arrive at the target position by the end of the settle window; the compiler currently refuses the operand because it has no service for settle yet.
