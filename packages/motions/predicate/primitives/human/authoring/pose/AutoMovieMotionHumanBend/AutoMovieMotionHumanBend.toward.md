# src/primitives/human/authoring/pose/AutoMovieMotionHumanBend.ts#AutoMovieMotionHumanBend.toward

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionHumanReachPole declaration { type: "pole", target } that tells the Motion compiler which frame the elbow or knee bends toward.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanBend.toward copies its frame target into the literal pole declaration and calls no helper; the Motion compiler resolves the bend direction.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBend.toward declares: Returns a pole elbow declaration carrying the authored frame target for the Motion compiler to bend the elbow toward. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanBend.test.ts ("toward bends the elbow toward the authored pole frame") checks the returned pole type as auxiliary, compiles right-arm reaches with opposite outward-up and inward-down world poles to the same side target, checks both palms land within 6 cm and the two solved elbows lie more than 1.5 cm apart with the outward-up pole drawing the elbow more outward and higher than the inward-down pole, checks both pole elbows differ from the same reach without a named bend and move outward-up or inward-down from it, and checks a repeated outward pole compile places the elbow identically.
