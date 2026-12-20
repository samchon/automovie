# src/primitives/human/authoring/gesture/AutoMovieMotionHumanGuard.ts#AutoMovieMotionHumanGuard.take

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The rear foot lands first. The entered lead selects the pair of authored sole targets and corresponding torso turn. The explicit neck tuck, knee depth and optional bounce share the stance interval.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanGuard.take binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanGuard.take takes the fighting stance and holds it. The rear foot steps to its place, then the lead foot. The lead shoulder turns forward, the chin tucks and the knees soften. Two public SDK tests in `packages/motions/src/primitives/human/authoring/gesture/AutoMovieMotionHumanGuard.test.ts` play the returned operations over the entered stand. The clock has a 0.3 s rear step, a 0.3 s lead step from `lead`, and the stance held for 0.6 s from `set`. They run on the `m-average` and `f-small` bodies.

- "take steps the rear foot and then the lead foot ahead, turns the lead shoulder forward, tucks the chin, softens the knees and holds the stance, for either lead and any body": plays a left and a right lead. Each case requires:
  - `lead` comes before `set`;
  - by `lead`, the rear sole moves at least `AutoMovieCoreFilmTolerance.SITE` across the floor while the lead sole stays within `SLIP`;
  - from `lead` to `set`, the lead sole moves at least `SITE`;
  - from `set` to the film's end, both soles stay within `SLIP`;
  - at `set`, the neck and both knees have flexed by at least `REFINEMENT_ANGLE` since the film's start;
  - at `set`, the lead foot and the lead upper arm stand more than `SITE` ahead of the rear ones along the entered line;
  - the bounds every motion keeps, and the same poses from two plays.
- "take sets the stance's line on what it faces, for any body": with a left lead facing a point to the performer's right, the same promises hold. The lead foot and the lead upper arm must stand ahead along the line to that point, not along the entered line.

Both tests fail at HEAD. Every case is refused with `groups[0][0].props.sink[0].depth: footwork lowers the hips by a length; no service turns a knee flexion into a hip sink here` (#5414), so none of the promises above is reached.

The tests do not measure the toes' turn, the size of the chin tuck, the knee flexion or the trunk turn against their ranges, the knees' bounce while the stance is held, or a take with no lead stated.
