# src/primitives/human/authoring/pose/AutoMovieMotionHumanBend.ts#AutoMovieMotionHumanBend.toward

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionHumanReachPole declaration { type: "pole", target } that tells the Motion compiler which frame the elbow or knee bends toward.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanBend.toward copies its frame target into the literal pole declaration and calls no helper; the Motion compiler resolves the bend direction.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBend.toward declares: Returns the IAutoMovieMotionHumanReachPole declaration { type: "pole", target } that tells the Motion compiler which frame the elbow or knee bends toward. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
