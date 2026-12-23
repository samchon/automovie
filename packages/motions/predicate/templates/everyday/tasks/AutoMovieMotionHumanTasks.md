# src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.holdInfant

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Custody.cradle` of the carrying arm with an optional sway, and an optional goal of the other palm on a site of the infant.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The arm, the sway, the supporting hand and both lengths are parameters. An arm that is not named is the one that holds the infant.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `care-hold-infant` asks for `held` before the end. It does not ask for the head in the crook of the elbow or for the other palm on the back.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.cprCompressionsAndRescue

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Reach` for each arm that taps the shoulder, strokes the sternum down and up and goes to the head, over a kneel that is required, with a look at the face during the check.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The compressions, the depth, the height of the upper palm, the check, the airway and all seconds are parameters. `CPR` holds authored values. The left palm lies on the sternum and the right one over it, which is stated in the template.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `care-cpr` asks for the tap, the compressions, their end and the tilt in order. The number and the depth of the presses and the palms on the sternum are not asked.

# src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.twoPersonFurnitureMove

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Custody.share` moves the piece through its poses for all grips, and one `Base.travel` walks this performer, whose steps set the length of the carry.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The poses of the piece, the grips of both people, the route and the lengths of the lift and the setting down are parameters. The arms do not swing, which is stated in the template.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `care-furniture-move` asks for the carry, the arrival and the setting down in order on the first carrier's clock. The grips of both people during the carry are not asked, and the pose for a doorway is not played.

# src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.paintStroke

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Trace.tool` leads the bristles along the path in the frame of the surface.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The brush, the path, the surface and the seconds are parameters. A next stroke may follow from the end with the grip kept.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `task-paint-stroke` asks for the tip of the brush at both ends of the path, on the straight way between them for the stated seconds, and for the grip.

- satisfied: true

# src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.hoeBed

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Trace.tool` leads the blade through four points of the bed, with an instant for each.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The four points and the three lengths are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `task-hoe-bed` asks for the blade at the raised place, at `bite`, at `pullEnd` and at `lifted`, and on the straight way between them, which runs in the soil only from `bite` to `pullEnd`.

- satisfied: true

# src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.setBrick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Custody.place` lays the bedding site of the brick on the course and lets it rest there.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The brick, the hand, the course, the last way, the withdrawal and the lengths are parameters. The brick may not turn on its course, which is stated in the template.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `task-set-brick` asks for the bed of the brick on its course and flat from `bedded` to the end, for a brick that comes down on it, for the hand on it until `bedded` and clear of it at the end.

- satisfied: true

# src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.carryWorkLoad

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Custody.share` moves the load for all grips, over a `Base.travel` whose steps set the length or over a `Base.stand` with authored seconds.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Both poses of the load, the grips, the route or the seconds and the settling are parameters. The arms do not swing, which is stated in the template.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `task-carry-plank` asks two people for their own grips, for the plank level throughout, for the stated way of the load and of both, and for a plank that stays from `carried`.

- satisfied: true

# src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.workUnderCar

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One goal of `Reach.arm` over a lying entry that bears on the back.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The side, the frame of the contact and the lengths are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `task-work-under-car` asks someone on their back for the palm up against its place from `contact` to `withdraw`, for the arm back where it was and for the lying end.

- satisfied: true

# src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.wrapBandage

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Trace.tool` leads a point of the roll around the limb. The strip is a staged piece of the scene.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The roll, the path in the frame of the limb and the seconds are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `task-wrap-bandage` asks for the mouth of the roll at both ends of its way round the limb, over the limb in the middle of it, and never nearer to its axis than the way allows.

- satisfied: true

# src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.sewStitch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One carry of the needle, one `Trace.tool` of its point through five places of the seam and optional keys of the digits.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The five places, the four lengths and the digits are parameters. Without keys of the digits that part is absent.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `task-sew-stitch` asks for the point at every stated place at its event and on the straight way between them. The keys of the fingers are given and not judged. The thread is not moved.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.knitStitch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The carry, the trace and the digits of `sewStitch`, in the frame of the needle that the other hand carries.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The five places, the four lengths and the digits are parameters. The resting needle belongs to the hand that does not work.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `task-knit-stitch` asks for the working point at every place about the tip of the resting needle, which the other hand keeps where it is. The keys of the fingers are given and not judged. The yarn is not moved.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.cprReach

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Reach.both` brings the two palms to their frames over a kneel that is required.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Both frames and both lengths are parameters. The template allows each reach to lean the trunk, which is stated there.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `task-cpr-reach` asks from the kneel for both palms down, one on the other, from `handsPlaced` to the end.

- satisfied: true

# src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.cprChestResponse

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One compression of the sternum that reads the pressing contact, over a lying entry on the back.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The contact, the limit of the depth and the seconds are parameters. The operation reads how deep the press goes.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays it. The test beside the file asks for a casualty who follows the moving press through the whole window. A case has to ask for a sternum that never passes the limit.
