# src/templates/activity/exercise/AutoMovieMotionHumanWorkout.ts#AutoMovieMotionHumanWorkout.jumpRope

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A support with stances and flights hops, two grips keep the handles, a drive turns the rope once for each hop, and `keepClear` asks the rope to pass under both soles from the first take-off to the last landing.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The stance is the rest of the author's period after the flight, declared as a split in two equal parts. The rope stands at half a turn in the middle of the flight by a declared key. The crouch between the hops is the author's own shape.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Here `machine-jump-rope` checks three passes in order. At each, both feet are off the floor and both soles lie over the middle of the cord, which goes round three times while both hands keep their handles. It ends standing.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/exercise/AutoMovieMotionHumanWorkout.ts#AutoMovieMotionHumanWorkout.cycling

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The shared machine ride seats the body with `Base.ride`, puts both feet on the pedals and both hands on the grips, and drives the crank through whole turns.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Sites, crank, count and period are the author's. One turn is 360 degrees by definition, and the legs follow the pedals in the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Here `machine-cycling` checks that both pedals and both feet go round twice, that a pedal is a whole stroke away after half a turn, that a turn lasts its second, that the feet stay at the pedals and the hands on the grips, and that the hips keep their place on the saddle.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/exercise/AutoMovieMotionHumanWorkout.ts#AutoMovieMotionHumanWorkout.rowing

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The same machine ride drives two slides, the seat and the handle, through the catch, the legs, the finish and the way back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The handle travels as far as the seat during the legs and on to its own stroke during the pull. Both strokes are the author's, and the function only places them on the instants.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Here `machine-rowing` checks the order of a stroke by the metres each part goes: the hips and the handle together through the legs, the handle alone through the pull and back, and the hips alone on the way to the next catch. The hands keep their grips and the feet their plates.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/exercise/AutoMovieMotionHumanWorkout.ts#AutoMovieMotionHumanWorkout.aSkip

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One support alternates the bearing foot. Each side drives a knee, loads, takes off, flies and lands on the same foot, with opposite arms in the same keys.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Knee, arms and dip are the author's angles, given to the side that drives and mirrored by name. The seconds of the five parts are authored. Broken: the dip and the flight must fit one another, and the author works out by hand which dip springs high enough for the seconds of the flight. Repair: a flight whose dip follows from its seconds, which the compiler lacks.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Here `conditioning-a-skip-left` and `-right` check the order of all ten instants of a pair, the driven thigh and knee at their authored flexions at each take-off, hips that rise and both feet off the floor in the flight, a landing on the foot that sprang with the other still up, the opposite arm ahead, and a standing end.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/exercise/AutoMovieMotionHumanWorkout.ts#AutoMovieMotionHumanWorkout.dance

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Steps are `Base.footwork` with footfalls, a bounce is its sinking hips and a sway its shifting weight. The turns are a `Base.support` that pivots on the ball of one foot through keyed postures. All of them run on phases of beats.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Each arrival is declared on a beat of the author's tempo or of a cue track, with an authored share of lead. The places of the feet, the dip and the postures are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The six `exercise-dance-*` cases ask a film at least as long as its beats, a standing end and the figure itself. A foot comes down on every beat of the steps and at no other second, and the hips are back where they began. The hips turn back on the beats of the bounce and the sway. The turns show the shoulders ahead, back and ahead over a foot that keeps its place, with the other foot up and, under the arm, the hand over the head.

Unproven: the cases are written, not run, and none plays a `figure` that mixes steps, dips and shifts. Repair: write that case, and run all when the engine is finished.

- satisfied: false

# src/templates/activity/exercise/AutoMovieMotionHumanWorkout.ts#AutoMovieMotionHumanWorkout.mountainPose

## @evidence .agents/skills/contracts/templates.md#primitive-composition

With seconds to enter, one support on both soles takes the pose and holds it: straight knees, an upright trunk and straight arms with the palms turned ahead. Without them it is the everyday stand, whose support and quiet sway come from there.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The pose is upright by its zero pitch, the arms hang by zero flexion and the palms turn by a share of the forearm's own range. The seconds are the author's.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Here `exercise-mountain-pose` asks for ten seconds in the pose with both soles planted, the crown still and plumb over the hips, straight knees and the palms ahead of the backs of the hands beside the thighs. `exercise-mountain-pose-quiet` plays the plain stand for its authored hold.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/exercise/AutoMovieMotionHumanWorkout.ts#AutoMovieMotionHumanWorkout.exercise

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Every kind is one support with its own contacts: planted feet for the squat, a stepping lead and a pivoting trailing foot for the lunges, one foot at a time for the raised legs, and stances with two flights for the jumping jack. The function brings the movement itself: `SQUATS`, `EXERCISE_MOVES` and `JUMPING_JACK` state the trunk, the knees and the arms, and the step and the landing are places in thigh, shank and shoulder shares.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The tables state what the exercise is made of: level thighs, square knees, the lean of the trunk, a share of the trunk's own turn. Hips and ankles over planted feet are never stated, so the compiler solves them for each body. The butt kick folds the knee to the 130 degrees that Novacheck measured in the swing of running; the other degrees are authored form. Halves of an authored length are declared as parts, and a change of the lead uses the declared mirror of the same posture.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The eleven `exercise-*` cases give no shape. They ask for hips that sink by a depth of the squat's own and thighs that come level, a front thigh level over a step with both knees square, hands on the side of the leg ahead in the twist, feet that keep their places in the split squat, a raised thigh or a folded knee with the other foot bearing, the leg up at `top<n>` and down at `bottom<n>`, and both feet in the air twice in every jumping jack with the soles apart and the hands over the head between.

Unproven: the cases are written, not run, and none plays the twist from the left leg or a shape of the author's own. Repair: write those cases, and run all when the engine is finished.

- satisfied: false

# src/templates/activity/exercise/AutoMovieMotionHumanWorkout.ts#AutoMovieMotionHumanWorkout.workout

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A row repeats its effort and its start position over the feet it stands on, with empty hands reached to their places. The kind chooses the movement from `WORKOUT_MOVES`; the arm circles are a circle that each fingertip traces beside its shoulder. A clean and a snatch are one support with a flight, whose taught positions `FLOOR_LIFTS` holds. A weight in one hand, or one in each, is a custody carry. A weight in both hands is a custody move from place to place where the exercise gives it a way of its own, such as from the thighs to the floor, and a carry by both grips in the rows whose arms swing it. The wall sit adds the back's contact with a named surface while it is held.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

A movement states the trunk, the knees and the arms, folds and stretches as shares of each joint's own range, and hands at body regions in shares of the shoulders and the forearm. Hips and ankles over planted feet are left to the compiler, and so is the arm behind a placed hand. A weight's places are the feet, the thighs, the shoulders and the breastbone with shares of the arm, so that it hangs or stands plumb for any body, and only a disc's radius is in metres. The start of the deadlift and of both floor lifts is the mean of experienced lifters in a published table; the other degrees, and the shares of a lift's seconds that its phases take, are authored form. The seconds down last from `eccentricStart<n>` to `bottom<n>` in every row, whether it lifts first or lowers first. A shape of the author's own replaces the row's shape together with its hand places.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Each of the 28 rows has a case that gives no shape, on both sides where one side works. It asks for what the row's name says, such as level thighs with the hands at the yoke, the hands at the shins on straight arms, the elbow past the back, a leg that swings from behind to ahead without a landing, a circle through its four quarters or a wrist over the forehead with the other at the hip. It also asks that the way down lasts the seconds of the lowering and the way up those of the lift, with unequal seconds in the rows that lift. The clean and the snatch are judged by the height of the bar at each phase, knees that bend again under it, heels that rise, both feet in the air and a landing a little wider. Seven cases keep a dumbbell in one hand and seven a pair. Fifteen take a barbell or a kettlebell in both hands, whose grips must stay on its sites, and the discs of the deadlift, the clean and the snatch come to the floor. One slides down a wall and stays on it.

Unproven: the cases are written, not run, and none plays a movement of the author's own. Repair: write that case, and run all when the engine is finished.

- satisfied: false

# src/templates/activity/exercise/AutoMovieMotionHumanWorkout.ts#AutoMovieMotionHumanWorkout.floorHold

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One support bears on both palms and on the toe tips or the soles at staged stations from the entry to `held`, in the shape of the kind.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The four stations are the author's frames. The shapes say what the holds are made of: a straight body, or square hips with the arms in line with the back. Their pitches are authored starts, and the compiler turns the body to the stations. A shape of the author's own, or the entered one, replaces them.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Here `floor-hold-plank` and `floor-hold-downwardDog` check the two seconds of the hold, both palms on the floor at their stations, and straight elbows and knees throughout. A plank keeps its heels up and one line from the neck to the feet; a dog puts its heels down and its hips at the top. Both end leaning.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/exercise/AutoMovieMotionHumanWorkout.ts#AutoMovieMotionHumanWorkout.deadHang

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is the apparatus hold with its apparatus set to the bar.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The call adds one name to the author's parameters and changes none of them.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Here `apparatus-dead-hang` checks the order and the two seconds of the hold, both hands on the bar over the head on straight arms, an upright trunk below them, both feet off the floor and a hanging end.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/exercise/AutoMovieMotionHumanWorkout.ts#AutoMovieMotionHumanWorkout.hangRings

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is the apparatus hold with its apparatus set to the rings.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Like the bar's hang it only adds a name. Each ring's grip is a site the author stages.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Here `apparatus-ring-hang` checks the order, the length of the hold, each hand's grip on its own ring over the head on straight arms, an upright trunk below them, both feet off the floor and a hanging end.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false
