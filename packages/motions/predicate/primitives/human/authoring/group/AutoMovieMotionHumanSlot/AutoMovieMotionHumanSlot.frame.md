# src/primitives/human/authoring/group/AutoMovieMotionHumanSlot.ts#AutoMovieMotionHumanSlot.frame

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It names the station frame where a body stands, sits or kneels to use a site; the Motion compiler resolves the station position from the entity, site and posture.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper; it spreads the props into the literal `{ type: "station", ...props }` target without computing a standing distance or stance.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two passing tests in `packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanSlot.test.ts` — `"claim and frame declare site reservations and station targets"` and `"grip claim without an entered grip and station frame resolution are refused explicitly"` — verify `AutoMovieMotionHumanSlot.frame` declarations, program admission, and explicit compiler refusals through `AutoMovieCompiler.motion`.
