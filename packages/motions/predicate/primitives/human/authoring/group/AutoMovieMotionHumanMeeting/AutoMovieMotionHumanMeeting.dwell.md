# src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.dwell

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns the ranged phase-length declaration stored on a shared meeting for how long the hands stay together; the Motion compiler resolves the range and times the contact.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and simply returns the `dwell` field already present on the `shared` declaration, adding no computation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanMeeting.dwell` keeps its promise: Motion primitive. It returns the ranged phase-length declaration stored on a shared meeting for how long the hands stay together; the Motion compiler resolves the range and times the contact. The SDK cases in `packages/motions/src/executable/cases/feature/grapplingFeatures.ts` (grappling-headlock-from-behind, grappling-restrain, grappling-*) exercise this declaration through the compiled template paths that use it, including the shared motion bounds of joint limits, clearance, continuity and determinism.
