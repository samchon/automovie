# src/primitives/human/authoring/group/AutoMovieMotionHumanSlot.ts#AutoMovieMotionHumanSlot.frame

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It names the station frame where a body stands, sits or kneels to use a site; the Motion compiler resolves the station position from the entity, site and posture.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper; it spreads the props into the literal `{ type: "station", ...props }` target without computing a standing distance or stance.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanSlot.frame: Motion primitive. It names the station frame where a body stands, sits or kneels to use a site; the Motion compiler resolves the station position from the entity, site and posture. The public SDK test `packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanSlot.test.ts` ("slot frame builds a station target at the authored posture") exercises `AutoMovieMotionHumanSlot.frame` directly and asserts that slot frame builds a station target at the authored posture.
