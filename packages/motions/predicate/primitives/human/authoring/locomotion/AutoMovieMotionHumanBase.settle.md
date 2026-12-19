# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.settle

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares settling from the entry posture into a posture expressed in a live frame as a settle operation carrying the authored target posture, live frame, via points and window for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It wraps the supplied props in the literal settle declaration and invokes no helper or frame calculation; the compiler evaluates the live frame and settles the pose.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.settle declares: It declares settling from the entry posture into a posture expressed in a live frame as a settle operation carrying the authored target posture, live frame, via points and window for the Motion compiler. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
