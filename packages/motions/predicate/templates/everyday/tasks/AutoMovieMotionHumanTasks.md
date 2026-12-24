# src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.holdInfant

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Custody.cradle` of the carrying arm with an optional sway, and an optional goal of the other palm on a site of the infant.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The arm, the sway, the supporting hand and both lengths are parameters. An arm that is not named is the one that holds the infant, as the parameter says.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `care-hold-infant` asks for the infant in custody all the while, for its head within 15 cm of the left elbow and for the right palm on its back from `held` to `relax`.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.cprCompressionsAndRescue

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Reach` for each arm over a kneel that is required, with a look at the face during the check. The lower one taps the shoulder, strokes the sternum down and up and goes to the forehead. The upper one lies on the back of the lower hand, so the pressing hand carries it, and goes to the chin.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The compressions, the depth, the lower hand, the check, the airway and all seconds are parameters. `CPR` is exported and stated as authored. The left hand is the lower one when none is named, as the parameter says.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `care-cpr` asks for the tap, the compressions, their end and the tilt in order, for the left palm on the shoulder during the check, for as many presses of that palm on the sternum as the author states, for the right palm on the back of the left hand through all of them, and for both palms on the forehead and the chin at the tilt.

Broken: the depth of a press is not asked, because the sternum of this casualty does not yield. Repair: a press and a chest that answer each other, two bodies whose places each read the other, which the engine lacks.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.twoPersonFurnitureMove

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Custody.share` moves the piece through its poses for all grips, and one `Base.travel` walks this performer, whose steps set the length of the carry.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The poses of the piece, the grips of both people, the route and the lengths of the lift and the setting down are parameters. The arms do not swing, because both hands hold the piece.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `care-furniture-move` asks for the carry, the arrival and the setting down in order on the first carrier's clock, for all four hands on the table on the way, for a table that goes 1 m within 5 cm, is lifted at least 10 cm and comes down again.

Broken: the pose for a doorway is not played. Repair: a case whose piece is turned on edge between two posts.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.paintStroke

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Trace.tool` leads the bristles along the path in the frame of the surface.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The brush, the path, the surface and the seconds are parameters. A next stroke may follow from the end with the grip kept.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `task-paint-stroke` asks for the tip of the brush at both ends of the path, on the straight way between them for the stated seconds, and for the grip.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.hoeBed

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Trace.tool` leads the blade through four points of the bed, with an instant for each.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The four points and the three lengths are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `task-hoe-bed` asks for the blade at the raised place, at `bite`, at `pullEnd` and at `lifted`, and on the straight way between them, which runs in the soil only from `bite` to `pullEnd`.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.setBrick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Custody.place` lays the bedding site of the brick on the course and lets it rest there.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The brick, the hand, the course, the last way, the withdrawal and the lengths are parameters. The brick may not turn on its course, which is what a bond is.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `task-set-brick` asks for the bed of the brick on its course and flat from `bedded` to the end, for a brick that comes down on it, for the hand on it until `bedded` and clear of it at the end.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.carryWorkLoad

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Custody.share` moves the load for all grips, over a `Base.travel` whose steps set the length or over a `Base.stand` with authored seconds.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Both poses of the load, the grips, the route or the seconds and the settling are parameters. The arms do not swing, because the hands hold the load.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `task-carry-plank` asks two people for their own grips, for the plank level throughout, for the stated way of the load and of both, and for a plank that stays from `carried`.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.workUnderCar

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One goal of `Reach.arm` over a lying entry that bears on the back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The side, the frame of the contact and the lengths are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `task-work-under-car` asks someone on their back for the palm up against its place from `contact` to `withdraw`, for the arm back where it was and for the lying end.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.wrapBandage

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Trace.tool` leads a point of the roll around the limb. A strip that the scene stages as a soft cloth between that point and the limb is led round it.

Broken: the strip does not come off the roll, so it is as long at first as at last. Repair: a soft thing that comes off a roll, which the engine lacks. The place that waits is tagged in the source.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The roll, the path in the frame of the limb and the seconds are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `task-wrap-bandage` asks for the mouth of the roll at both ends of its way round the limb, over the limb in the middle of it, and never nearer to its axis than the way allows.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.sewStitch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One carry of the needle, one `Trace.tool` of its point through five places of the seam and optional keys of the digits. A thread that the scene stages as a soft cord at the eye of the needle follows it.

Broken: the thread does not stay in the two holes and does not draw the fabric together. Repair: a soft cord that runs through a named place of another thing, which the engine lacks. The place that waits is tagged in the source.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The five places, the four lengths and the digits are parameters. Without keys of the digits that part is absent.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `task-sew-stitch` asks for the point at every stated place at its event and on the straight way between them, for the pads of the thumb and the index by the place that is held, and for a middle finger with the bend its key states at `pierced`.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.knitStitch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The carry, the trace and the digits of `sewStitch`, in the frame of the needle that the other hand carries.

Broken: the yarn is not taken along and no loop is left. Repair: a soft cord that runs through a named place of another thing, which the engine lacks. The place that waits is tagged in the source.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The five places, the four lengths and the digits are parameters. The resting needle belongs to the hand that does not work.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `task-knit-stitch` asks for the working point at every place about the tip of the resting needle, which the other hand keeps where it is, for the pad of the thumb by the place that is held, and for an index with the bend its key states at `wrapped`.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.cprReach

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Reach.both` brings the two palms to their frames over a kneel that is required.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Both frames, both lengths and what the body does for a palm beyond the arm are parameters. The trunk leans when the author names no recourse, as the parameter says, because the weight of a press comes from above it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `task-cpr-reach` asks from the kneel for both palms down, one on the other, from `handsPlaced` to the end.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.cprChestResponse

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One compression of the sternum that reads the pressing contact, over a lying entry on the back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The contact, the limit of the depth and the seconds are parameters. The operation reads how deep the press goes.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The test beside the file asks for a casualty who follows the moving press through the whole window and never passes the limit.

Broken: no feature case plays it with a person who presses. The press would read the sternum and the sternum the press. Repair: two bodies whose places each read the other, which the engine lacks.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false
