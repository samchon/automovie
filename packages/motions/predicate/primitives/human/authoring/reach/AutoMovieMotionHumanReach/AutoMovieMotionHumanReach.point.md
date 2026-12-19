# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.point

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a pointing index finger aligned with a target out of contact and its relaxation; the Motion compiler aims the finger and follows a moving target.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It invokes no helper and returns only the `reachPoint` operation record containing the caller's props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanReach.point lays the index finger in line with a target out of touch and relaxes the hand by the end. The public SDK test "point lays the index finger in line with a target out of touch on either side, for any body, and relaxes the hand by the end" in `packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.test.ts` checks this. It prepares the performance through `AutoMovieMotionHumanPerformance.prepare` on the `m-average` and `f-small` bodies, pointing with each hand at a target 2.5 m ahead and 0.8 m to that hand's side. At the `point` instant, the first phalanx from the index knuckle to its middle joint lies within `AutoMovieCoreFilmTolerance.SITE_ATTITUDE` of the line from the knuckle to the target. By the film's end the hand is back within `AutoMovieCoreFilmTolerance.SITE` of where it started.
