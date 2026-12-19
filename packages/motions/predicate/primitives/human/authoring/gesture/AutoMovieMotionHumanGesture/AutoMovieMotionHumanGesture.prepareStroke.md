# src/primitives/human/authoring/gesture/AutoMovieMotionHumanGesture.ts#AutoMovieMotionHumanGesture.prepareStroke

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an IAutoMovieMotionHumanGesture.IStroke clock and operation declarations by calling src/internal/human-gesture/declareHumanGesture.ts#declareHumanGesture; the Motion compiler solves the gesture strokes and pose.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanGesture.prepareStroke delegates to declareHumanGesture and its declareGestureArm, declareGestureJoints, declareGestureTouch and declareGestureEmblem declaration builders, using GESTURE_ARM/STROKE/TEMPO data; those helpers only emit phase and operand declarations and no solver runs.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanGesture.prepareStroke makes a gesture with the hands, the head or the trunk through four phases: `prepare`, `strokeStart`, `strokeEnd` and `retract`. The public SDK tests in `packages/motions/src/primitives/human/authoring/gesture/AutoMovieMotionHumanGesture.test.ts` play the returned clock and operations over the entered stand, on the `m-average` and `f-small` bodies. Each played case requires the four phases in order, the bounds every motion keeps, and the same poses from two plays.

- "prepareStroke waves the stated hand through its four phases in order and brings it back, for any body": the stated hand travels at least `AutoMovieCoreFilmTolerance.SITE` by `strokeStart` and ends within it of where it started, for either hand.
- "prepareStroke repeats the wave for a stated count, so more beats last longer": a wave of three beats ends later than one of two.
- "prepareStroke lays the index tip on the face region a self-touch names through the stroke, for any body": touchFace, pushGlasses and scratchHead keep the right index tip on the forehead, the nose bridge and the right temple from `strokeStart` to `strokeEnd`.
- "prepareStroke lays the palms flat on each other through a palms-together stroke, for any body".
- "prepareStroke keeps a nod's flexion and a head shake's twist within a conversational swing, for any body": the head stays within 20 degrees (Hadar, Steiner, Grant and Rose 1983).
- "prepareStroke lays the right index finger in line with a pointed target as the stroke starts, and keeps the phases in order": at `strokeStart`, the first phalanx lies within `AutoMovieCoreFilmTolerance.SITE_ATTITUDE` of the line to the target.

The count, nod and point tests pass. The other three fail until #5412 is resolved:

- the self-touches miss their region by 140 to 173 mm, and the fingers pass into the chest or head;
- in palms-together, the forearm passes into the hips;
- the left wave on `f-small` reverses the forearm 54.6 mm.

The kinds without their own promise (cheer, clap, bow and the rest) are not played by these tests.
