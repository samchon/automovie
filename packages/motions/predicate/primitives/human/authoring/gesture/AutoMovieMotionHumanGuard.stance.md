# src/primitives/human/authoring/gesture/AutoMovieMotionHumanGuard.ts#AutoMovieMotionHumanGuard.stance

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a side rule naming the stance foot; the compiler resolves which side the rule denotes for the entered performer.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Returns the literal stance side-rule object with the given foot unchanged, performing no lookup or body read.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanGuard.stance names a side by the stance the performer stands in. The public SDK test "stance names the lead or the rear side by the stance the performer stands in, for any body", in `packages/motions/src/primitives/human/authoring/gesture/AutoMovieMotionHumanGuard.test.ts`, first plays `AutoMovieMotionHumanStrike.guard` in an orthodox or a southpaw stance. A sided operation then follows, chosen by `stance("lead")` or `stance("rear")`; each side raises its own upper arm by the ready instant. Over that raise, the named side's hand must travel at least `AutoMovieCoreFilmTolerance.SITE`, and the other hand must stay within it:

- orthodox: the left hand for the lead and the right for the rear;
- southpaw: the right hand for the lead and the left for the rear.

Each of the 8 cases also requires the bounds every motion keeps and the same poses from two plays. They run on `m-average` and `f-small`.

The test fails at HEAD. The preceding `Strike.guard` is refused in every case with `groups[0][0].props.sink[0].depth: footwork lowers the hips by a length; no service turns a knee flexion into a hip sink here` (#5414), so the side the rule names is not reached.
