# src/primitives/human/authoring/gaze/AutoMovieMotionHumanLook.ts#AutoMovieMotionHumanLook.aim

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionHumanPartAim declaration { type: "aim", props } for the caller's pointing interval, bone axis and target; the Motion compiler aims the chain.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanLook.aim builds only that literal operation object from its props and calls no helper, so no calculation or fit lies on its path; the Motion compiler computes the aiming motion.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanLook.aim declares: Returns an IAutoMovieMotionHumanPartAim declaration naming the effector bone, axis, root, target and frozen tracking, and the Motion compiler points that bone axis at the target. The public SDK test packages/motions/src/primitives/human/authoring/gaze/AutoMovieMotionHumanLook.test.ts ("aim points the bone axis at a frozen target and refuses an unrelated root or zero axis") compiles aim on the head toward a world target, checks the displayed head +Z axis points within 0.999 dot of the target direction and repeats identically, and checks refusals for an unrelated root as parameter operands[0].props.root, a zero axis as parameter operands[0].props.axis, and a missing held effector as affordance operands[0].props.effector.
