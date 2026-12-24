# src/templates/everyday/tasks/AutoMovieMotionHumanAgeState.ts#AutoMovieMotionHumanAgeState.elderlyCarefulTransitions

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A single `Base.support` carries both directions. Its contacts are the two feet, the seat and the hands, and its keys are the author's postures at the named instants.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The rocks, the postures and every second are parameters. The preset `CAREFUL` states the lean of the trunk in degrees as an authored choice and no joint of a leg, so the hips, the knees and the ankles follow from the seat and the soles. The function repeats the two rock postures as often as the author counts and says which instants open and close each contact. It works out no lean, no knee angle and no balance.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `age-careful-rise-armrests` and `age-careful-rise-thighs` rise from an armchair. They ask for a chest that goes ahead at each rock and back after the first, a seat that bears until the last rock is over, hands that bear from `braced` to `released`, one second of pause and soles that stay. The case `age-careful-sit` asks that the hands bear while the seat does not yet, and that the seat bears from `seatContact` on.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanAgeState.ts#AutoMovieMotionHumanAgeState.childPlayfulLocomotion

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Each game has its own means. The hop is one `Base.support` with a flight for each mark, the twirl is a `Base.footwork` with arms added by `Pose.add`, and the tug is a hand phrase with a gaze and a face laid beside it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

A hop states its seconds in the air, its landing places and the bent leg before and after each flight, and the compiler finds the height. The bent leg of the preset states its knee alone; the hip and the ankle follow over the planted foot. A twirl states degrees for each foot about the middle of the entered soles as a `turn` frame, which the compiler places. No key of a hop asks for a balanced body, since the body travels over the foot. A hop on the left foot uses the author's posture through `mirrored`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `age-hop-left` on a small body and `age-hop-right` on a tall one ask that the sole rises at least 5 cm from the leave to the middle of each of three hops, where free fall for 0.24 seconds rises 7 cm, and that the hips come up over each push. They ask for the other foot off the floor at each landing and for its bent knee, and the test beside the file for the bent leg before and after each flight. `age-twirl` asks for a chest that faces back at the third step and ahead at the end, with the palms apart by at least 1.8 times the length of an arm. `age-tug-sleeve` asks a small performer's fingertip to stay on the wrist of a taller one through the pulls and the head to face them at the end of the pulls.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanAgeState.ts#AutoMovieMotionHumanAgeState.sleeveTugged

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One repeated `Pose.add` is laid over the body as entered. Nothing else is claimed, so the stance and the other arm stay with whatever the performer already does.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The angles that give and the seconds of a pull come from the author. The length of all pulls is a `paced` length, and the compiler multiplies it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

In `age-tug-sleeve` the taller performer plays it beside the child. The case asks for an upper arm at least 4 degrees further ahead halfway through the first pull than at the start.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanAgeState.ts#AutoMovieMotionHumanAgeState.toddlerWalk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is `Gait.timidWalk` under its own name. The travel and the carriage that raises the hands come from there.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The width, the stride, the roll of the trunk and the near fall are values of the preset `TODDLER` that the author may replace. The width, the stride and the lift are shares of the performer's own legs, and the clearance of the toes is stated in metres. The function adds none.

The three rolls of the trunk are counted over the route and do not keep step on a longer one. Repair: state `gait.list` in their place when the walk service plays it.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `age-toddler-walk-f-small` and `age-toddler-walk-m-tall` walk two metres. They ask for palms above the shoulders and heels at least a tenth of the hip height apart from `carried` to `carriedEnd`, for the instants of the near fall in order and for the hips over the goal at `arrive`. That the trunk rolls is not judged, and neither body is a toddler.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanAgeState.ts#AutoMovieMotionHumanAgeState.plopDown

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The feet and, from `seatContact`, the pelvis are contacts of one `Base.support`. The two postures of the author are its keys, and the body is free to fall between them.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The seconds of the drop, the lean of the trunk and the bend of the knees at the landing are given. The hips, the ankles and where the pelvis meets the floor behind the feet follow from the compiler's fit of the seat and both soles.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `age-plop-down-` on a small, a tall and a short legged body ask for hips lower by at least 0.7 of the hip height after the 0.45 seconds of the drop, for a seat that bears from then to the end, for soles that bear and stay throughout under knees that stand above the hips and for a seated end.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false
