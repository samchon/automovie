# src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.holdInfant

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Custody.cradle` of the carrying arm with an optional sway, and an optional goal of the other palm on a site of the infant.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The arm, the sway, the supporting hand and both lengths are parameters. An arm that is not named is the one that holds the infant.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `care-hold-infant` asks for `held` before the end. It does not ask for the head in the crook of the elbow or for the other palm on the back. The capture case of `householdPlacementCases.ts` shows it after a pick-up.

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

No feature case plays it. A capture case of `householdWorkCases.ts` shows it once its brush is supplied. A case has to ask for the bristles on the surface along the path.

# src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.hoeBed

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Trace.tool` leads the blade through four points of the bed, with an instant for each.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The four points and the three lengths are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays it. A capture case of `householdWorkCases.ts` shows it once its hoe is supplied. A case has to ask for the blade at the soil from `bite` to `pullEnd` and clear of it at `lifted`.

# src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.setBrick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Custody.place` lays the bedding site of the brick on the course and lets it rest there.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The brick, the hand, the course, the last way, the withdrawal and the lengths are parameters. The brick may not turn on its course, which is stated in the template.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays it. A capture case of `householdPlacementCases.ts` shows it. A case has to ask for the brick square on the course from `bedded` and for custody that passes to it at `released`.

# src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.carryWorkLoad

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Custody.share` moves the load for all grips, over a `Base.travel` whose steps set the length or over a `Base.stand` with authored seconds.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Both poses of the load, the grips, the route or the seconds and the settling are parameters. The arms do not swing, which is stated in the template.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays it. A capture case of `householdWorkCases.ts` shows it, and the test beside the file asks that two carriers keep their own grips on one load.

# src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.workUnderCar

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One goal of `Reach.arm` over a lying entry that bears on the back.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The side, the frame of the contact and the lengths are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays it. A capture case shows it, and the test beside the file asks for a back that stays supported while only the free arm works.

# src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.wrapBandage

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Trace.tool` leads a point of the roll around the limb. The strip is a staged piece of the scene.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The roll, the path in the frame of the limb and the seconds are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays it. A capture case of `householdWorkCases.ts` shows it once its roll is supplied. A case has to ask for a roll that goes round the limb without entering it.

# src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.sewStitch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One carry of the needle, one `Trace.tool` of its point through five places of the seam and optional keys of the digits.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The five places, the four lengths and the digits are parameters. Without keys of the digits that part is absent.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays it. A capture case shows it once its needle is supplied. A case has to ask for the point through both holes at `pierced` and `emerged`. The thread is not moved.

# src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.knitStitch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The carry, the trace and the digits of `sewStitch`, in the frame of the needle that the other hand carries.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The five places, the four lengths and the digits are parameters. The resting needle belongs to the hand that does not work.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays it. A capture case shows it once its needles are supplied. A case has to ask for the point at each place in the frame of the resting needle. The yarn is not moved.

# src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.cprReach

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Reach.both` brings the two palms to their frames over a kneel that is required.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Both frames and both lengths are parameters. The template allows each reach to lean the trunk, which is stated there.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays it. A capture case shows it once its kneel is supplied, and the test beside the file asks for both palms from the supported kneel.

# src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.cprChestResponse

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One compression of the sternum that reads the pressing contact, over a lying entry on the back.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The contact, the limit of the depth and the seconds are parameters. The operation reads how deep the press goes.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays it. The test beside the file asks for a casualty who follows the moving press through the whole window. A case has to ask for a sternum that never passes the limit.
