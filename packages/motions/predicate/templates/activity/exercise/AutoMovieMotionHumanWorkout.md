# src/templates/activity/exercise/AutoMovieMotionHumanWorkout.ts#AutoMovieMotionHumanWorkout.jumpRope

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A support with stances and flights hops, two grips keep the handles, a drive turns the rope once for each hop, and `keepClear` asks the rope to pass under both soles from the first take-off to the last landing.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The stance is the rest of the author's period after the flight, declared as a split in two equal parts. The rope stands at half a turn in the middle of the flight by a declared key.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Here `machine-jump-rope` checks three passes of the rope in order, both feet off the floor at the first two and both hands on the handles between the first and the last.

# src/templates/activity/exercise/AutoMovieMotionHumanWorkout.ts#AutoMovieMotionHumanWorkout.cycling

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The shared machine ride seats the body with `Base.ride`, puts both feet on the pedals and both hands on the grips, and drives the crank through whole turns.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Sites, crank, count and period are the author's. One turn is 360 degrees by definition, and the legs follow the pedals in the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Here `machine-cycling` checks the order and the second of a turn, a point of the machine that comes back to its place within the site tolerance, and hands and feet in contact from the first turn to `pedalled`.

# src/templates/activity/exercise/AutoMovieMotionHumanWorkout.ts#AutoMovieMotionHumanWorkout.rowing

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The same machine ride drives two slides, the seat and the handle, through the catch, the legs, the finish and the way back.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The handle travels as far as the seat during the legs and on to its own stroke during the pull. Both strokes are the author's, and the function only places them on the instants.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Here `machine-rowing` checks two finishes before `returned`, a stroke with travel in it, and both hands and feet in contact from the first finish to the end. The order of seat and handle is not asked.

# src/templates/activity/exercise/AutoMovieMotionHumanWorkout.ts#AutoMovieMotionHumanWorkout.aSkip

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One support alternates the bearing foot. Each side drives a knee, loads, takes off, flies and lands on the same foot, with opposite arms in the same keys.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Knee, arms and dip are the author's angles, given to the side that drives and mirrored by name. The seconds of the five parts are authored.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Here `conditioning-a-skip-left` and `-right` check the order of all ten instants of a pair, the driven thigh and knee at their authored flexions at each take-off, and a standing end.

# src/templates/activity/exercise/AutoMovieMotionHumanWorkout.ts#AutoMovieMotionHumanWorkout.dance

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Steps are `Base.footwork` with footfalls, a bounce is its sinking hips and a sway its shifting weight. The turns are a `Base.support` that pivots on the ball of one foot through keyed postures. All of them run on phases of beats.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Each arrival is declared on a beat of the author's tempo or of a cue track, with an authored share of lead. The places of the feet, the dip and the postures are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The six `exercise-dance-*` cases ask a film at least as long as its beats and a standing end. They take their scores from a stage that the default list leaves out, and then they refuse for a missing input.

# src/templates/activity/exercise/AutoMovieMotionHumanWorkout.ts#AutoMovieMotionHumanWorkout.mountainPose

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It names the standing pose of yoga for the everyday stand and passes its parameters on, so support and quiet sway come from there.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The body is one call with the author's own parameters, among them the hold.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Here `exercise-mountain-pose` asks a film of ten seconds or more and a standing end. It needs a hold from its stage and refuses without one, as the default list gives none.

# src/templates/activity/exercise/AutoMovieMotionHumanWorkout.ts#AutoMovieMotionHumanWorkout.exercise

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Every kind is one support with its own contacts: planted feet for the squat, a stepping lead and a pivoting trailing foot for the lunges, one foot at a time for the raised legs, and stances with two flights for the jumping jack.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Postures, tempo, pauses and foot stations are the author's. Halves of an authored length are declared as parts, and a change of the lead uses the declared mirror of the same posture.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The seven `exercise-*` cases ask three bottoms in order, a standing end, and for the lowering kinds hips that rise from each bottom to its top. They take tempo and shapes from a stage that the default list leaves out, and then they refuse for a missing input.

# src/templates/activity/exercise/AutoMovieMotionHumanWorkout.ts#AutoMovieMotionHumanWorkout.workout

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A standing row repeats an effort and a rest over the feet it stands on, and carries a weight in one hand when a load is given. The wall sit adds the back's contact with a named surface while it is held.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Shapes, tempo and count are parameters, and so are the part of the foot that bears and the leg that leaves the floor. The kind of a standing row names it and changes nothing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The `exercise-row-*` cases ask two bottoms and tops in turn, rising hips for the squats and floor lifts, and a standing end, and refuse without a row in their stage. No feature case plays the wall sit or a carried weight.

# src/templates/activity/exercise/AutoMovieMotionHumanWorkout.ts#AutoMovieMotionHumanWorkout.floorHold

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One support bears on both palms and on the toe tips or the soles at staged stations from the entry to `held`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The posture is the entered one and the four stations are the author's frames. The kind picks the part of the foot.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Here `floor-hold-plank` and `floor-hold-downwardDog` check the two seconds of the hold, all four contacts throughout it and a leaning end.

# src/templates/activity/exercise/AutoMovieMotionHumanWorkout.ts#AutoMovieMotionHumanWorkout.deadHang

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is the apparatus hold with its apparatus set to the bar.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The call adds one name to the author's parameters and changes none of them.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Here `apparatus-dead-hang` checks the order, the two seconds of the hold, both hands on the bar and a hanging end.

# src/templates/activity/exercise/AutoMovieMotionHumanWorkout.ts#AutoMovieMotionHumanWorkout.hangRings

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is the apparatus hold with its apparatus set to the rings.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Like the bar's hang it only adds a name. Each ring's grip is a site the author stages.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Here `apparatus-ring-hang` checks the order, the length of the hold, each hand on its ring and a hanging end.
