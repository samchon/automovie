# src/templates/everyday/tasks/AutoMovieMotionHumanAgeState.ts#AutoMovieMotionHumanAgeState.elderlyCarefulTransitions

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A single `Base.support` carries both directions. Its contacts are the two feet, the seat and the hands, and its keys are the author's postures at the named instants.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The rocks, the postures and every second are parameters. The function repeats the two rock postures as often as the author counts and says which instants open and close each contact. It works out no lean, no knee angle and no balance.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `age-careful-rise-armrests` and `age-careful-rise-thighs` rise from an armchair. They ask for a chest that goes ahead at each rock and back after the first, a seat that bears until the last rock is over, hands that bear from `braced` to `released`, one second of pause and soles that stay. The case `age-careful-sit` asks that the hands bear while the seat does not yet, and that the seat bears from `seatContact` on.

# src/templates/everyday/tasks/AutoMovieMotionHumanAgeState.ts#AutoMovieMotionHumanAgeState.childPlayfulLocomotion

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Each game has its own means. The hop is one `Base.support` with a flight for each mark, the twirl is a `Base.footwork` with arms added by `Pose.add`, and the tug is a hand phrase with a gaze and a face laid beside it.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

A hop states its seconds in the air, its landing places and the bent leg before and after each flight, and the compiler finds the height. A twirl states degrees for each foot about the middle of the entered soles as a `turn` frame, which the compiler places. No key of a hop asks for a balanced body, since the body travels over the foot. A hop on the left foot uses the author's posture through `mirrored`.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `age-hop-left` and `age-hop-right` ask for both feet off the floor halfway through each of three hops, for the other foot off the floor at each landing and for its bent knee, and the test beside the file for the bent leg before and after each flight. `age-twirl` asks for a chest that faces back at the third step and ahead at the end, with the palms a metre apart. `age-tug-sleeve` asks a small performer's fingertip to stay on the wrist of a taller one through the pulls and the head to face them at the end of the pulls.

# src/templates/everyday/tasks/AutoMovieMotionHumanAgeState.ts#AutoMovieMotionHumanAgeState.sleeveTugged

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One repeated `Pose.add` is laid over the body as entered. Nothing else is claimed, so the stance and the other arm stay with whatever the performer already does.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The angles that give and the seconds of a pull come from the author. The length of all pulls is a `paced` length, and the compiler multiplies it.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

In `age-tug-sleeve` the taller performer plays it beside the child. The case asks for an upper arm at least 4 degrees further ahead halfway through the first pull than at the start.

# src/templates/everyday/tasks/AutoMovieMotionHumanAgeState.ts#AutoMovieMotionHumanAgeState.toddlerWalk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is `Gait.timidWalk` under its own name. The travel and the carriage that raises the hands come from there.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The width, the stride and the near fall are values of the preset `TODDLER` that the author may replace. The function adds none.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `age-toddler-walk` walks two metres. It asks for palms above the shoulders and heels at least 8 cm apart from `carried` to `carriedEnd`, for the instants of the near fall in order and for the hips over the goal at `arrive`. It plays an adult body, so it says nothing about a body of a toddler's size.

# src/templates/everyday/tasks/AutoMovieMotionHumanAgeState.ts#AutoMovieMotionHumanAgeState.plopDown

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The feet and, from `seatContact`, the pelvis are contacts of one `Base.support`. The two postures of the author are its keys, and the body is free to fall between them.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The seconds of the drop and the angles at the landing are given. Where the pelvis meets the floor behind the feet follows from the compiler's solve.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `age-plop-down` asks for hips at least 40 cm lower after the 0.45 seconds of the drop, for a seat that bears from then to the end and for a seated end.
