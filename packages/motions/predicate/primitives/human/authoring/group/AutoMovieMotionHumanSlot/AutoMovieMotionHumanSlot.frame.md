# src/primitives/human/authoring/group/AutoMovieMotionHumanSlot.ts#AutoMovieMotionHumanSlot.frame

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It names the station frame where a body stands, sits or kneels to use a site; the Motion compiler resolves the station position from the entity, site and posture.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper; it spreads the props into the literal `{ type: "station", ...props }` target without computing a standing distance or stance.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanSlot.frame names the place where the body stands, sits or kneels to use a site. The public SDK test "frame stands the body before a trolley's handle, the handle within the near arm's reach ahead, for any body", in `packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanSlot.test.ts`, plays `m-average` and `f-small`. Each walks with a `travel` to `frame({ entity: "trolley", site: "handle", posture: "stand" })` of an `AutoMovieArchetypeCart` trolley fixed 1.5 m ahead.

At the end of the walk, the test requires:

- the handle lies ahead along the hips' facing;
- the handle lies no farther from the right shoulder than the grip's full reach, read off the same frame: shoulder to elbow, elbow to wrist, and wrist to the middle knuckle.

At HEAD the handle lies ahead for both bodies and within `f-small`'s reach. It lies 0.670 m from `m-average`'s shoulder, against a reach of 0.657 m. This is the open #5424.

The test does not measure the `seat` or `kneel` postures, a second site (`other`), the handle's height against working height, or the elbow angle the stance leaves.
