# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.both

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns the `reachBoth` operation holding the two arms' declared stages and recourse; the Motion compiler solves both arms together and lets one hand's goal follow the other arm.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It invokes no helper and performs no computation, only tagging `props` with the `reachBoth` operation type.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanReach.both lays each palm on its own point over the hold and brings both arms back by the end. The public SDK test "both lays each palm on its own point over the hold and brings both arms back by the end, for any body" in `packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.test.ts` checks this. It plays the operation on the `m-average` and `f-small` bodies, twice each. The left palm lies on a point ahead of the left shoulder and the right palm on its mirror, from `hold` to `back`. Each hand ends within `AutoMovieCoreFilmTolerance.SITE` of where it started. The play also keeps the bounds every motion keeps: contact, slip, clearance, joint range, continuity and balance. Both plays give the same poses.
