# src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.pressSites

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns the `pressSites` operation holding contacts, default side and instants for pressing one or more targets; the Motion compiler solves hand placement and contact.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and tags the supplied props directly as `pressSites`, computing nothing.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanHand.pressSites: Motion primitive. It returns the `pressSites` operation holding contacts, default side and instants for pressing one or more targets; the Motion compiler solves hand placement and contact. The public SDK test `packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.test.ts` ("hand pressSites keeps the press contacts and arm mode") exercises `AutoMovieMotionHumanHand.pressSites` with one index contact and `arms: "kept"`, asserting the `pressSites` type, one contact and the kept arm mode.
