# src/primitives/human/authoring/gesture/AutoMovieMotionHumanGesture.ts#AutoMovieMotionHumanGesture.prepareStroke

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an IAutoMovieMotionHumanGesture.IStroke clock and operation declarations by calling src/internal/human-gesture/declareHumanGesture.ts#declareHumanGesture; the Motion compiler solves the gesture strokes and pose.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanGesture.prepareStroke delegates to declareHumanGesture and its declareGestureArm, declareGestureJoints, declareGestureTouch and declareGestureEmblem declaration builders, using GESTURE_ARM/STROKE/TEMPO data; those helpers only emit phase and operand declarations and no solver runs. Without a named hand it states both sides as `sided` operations and lengths under the dominant-hand rule, which the compiler resolves; a head, shoulder or trunk gesture's preparation and retraction are the `gesture.travel` default, which the compiler settles and reports.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanGesture.prepareStroke makes a gesture with the hands, the head or the trunk through four phases: `prepare`, `strokeStart`, `strokeEnd` and `retract`. The public SDK tests in `packages/motions/src/primitives/human/authoring/gesture/AutoMovieMotionHumanGesture.test.ts` play the returned clock and operations over the entered stand, on the `m-average` and `f-small` bodies. Each played case requires the four phases in order, the bounds every motion keeps, and the same poses from two plays.

- "prepareStroke waves the stated hand side to side once for each stated beat and brings it back, for any body": a wave of three beats is played with either hand. The test reads the hand joint's world sideways position at the 24 Hz grid of the stroke, from `strokeStart` to `strokeEnd`. It requires that the hand moves sideways at least `AutoMovieCoreFilmTolerance.SITE` from where the stroke starts, and that it reaches the far end of that sweep three times. The hand must also travel at least `SITE` by `strokeStart` and end within `SITE` of where it started.
- "prepareStroke repeats the wave for a stated count, so two beats wave twice and end sooner than three": on `m-average`, a two-beat wave with the right hand reaches the far end of its sideways sweep twice, and it ends before a three-beat wave.
- "prepareStroke lays the index tip on the face region a self-touch names through the stroke, for any body": touchFace, pushGlasses and scratchHead keep the right index tip on the forehead, the nose bridge and the right temple from `strokeStart` to `strokeEnd`.
- "prepareStroke lays the palms flat on each other through a palms-together stroke, for any body".
- "prepareStroke swings the head in a nod's flexion and a head shake's twist by a conversational angle, once for each stated beat, for any body": a two-beat nod and a two-beat shake are each played on both bodies. Over the stroke, measured from where the stroke starts, the head's farthest flexion in the nod and farthest twist in the shake lie between 5 and 20 degrees (Hadar, Steiner, Grant and Rose 1983). The head also reaches that farthest side twice.
- "prepareStroke lays the right index finger in line with a pointed target as the stroke starts, and keeps the phases in order": at `strokeStart`, the first phalanx lies within `AutoMovieCoreFilmTolerance.SITE_ATTITUDE` of the line to the target.

The count, nod and point tests pass. The other three fail until #5412 is resolved:

- the self-touches miss their region by 140 to 173 mm, and the fingers pass into the chest or head;
- in palms-together, the forearm passes into the hips;
- the left wave on `f-small` reverses the forearm 54.6 mm. The wave's sweep and beats pass on all four cases.

The tests do not measure:

- the wave's palm facing forward, or its place beside the head at eye height;
- the nod's and the shake's other head axes, or the shake's turn to both sides;
- the beat counts each kind takes when no count is stated;
- the kinds without their own promise (cheer, clap, bow and the rest), which these tests do not play.
