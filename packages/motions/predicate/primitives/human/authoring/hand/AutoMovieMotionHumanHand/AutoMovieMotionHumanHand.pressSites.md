# src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.pressSites

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns the `pressSites` operation holding contacts, default side and instants for pressing one or more targets; the Motion compiler solves hand placement and contact.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and tags the supplied props directly as `pressSites`, computing nothing.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanHand.pressSites` keeps its promise: Motion primitive. It returns the `pressSites` operation holding contacts, default side and instants for pressing one or more targets; the Motion compiler solves hand placement and contact. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.
