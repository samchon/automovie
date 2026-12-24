# src/templates/activity/exercise/AutoMovieMotionHumanLoaded.ts#AutoMovieMotionHumanLoaded.farmersCarry

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is `AutoMovieMotionHumanCarrying.walkWithLoad` with one weight on each straight arm, so a walk with weights has one declaration. The American Council on Exercise (exercise 359) describes a weight in each hand with a firm grip, arms that rest along the sides with the weights next to the hips, a straight back and a walk over a set distance. It then turns around and walks back, which is a second set here.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The way, its gait and its seconds are the author's. Each hand hangs from its own shoulder at the stated degrees from the plumb. The 5 degrees without them are a choice of this template that keeps a weight off the thigh. The body does not yet lean or shorten its steps under the weight; the `@todo` of `walkWithLoad` names that service.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Two cases, at 5 and at 15 degrees, walk 3 m with a 20 kg dumbbell in each hand from the first second. They ask for the stated seconds, both weights in their hands all the way, a trunk within 15 degrees of plumb, nearly straight arms let out by the stated angle and hips that travel the 3 m within 5 cm.

Unproven: the cases and the unit test are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/exercise/AutoMovieMotionHumanLoaded.ts#AutoMovieMotionHumanLoaded.medicineBallSlam

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The two feet, the positions of the trunk and the knees, both palms on the ball and one launch per repetition make the set. The American Council on Exercise (exercise 182) describes the ball before the chest between facing palms, the hips that go back into a hinge with the ball between the legs, the swing over and behind the head on straight legs and the balls of the feet, and the throw straight down while the weight drops back into the hips. Its variation lets a bouncing ball come back into the hands for the next repetition, and a stated speed of the last throw leaves the ball on the floor.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The palms lie one radius of the ball from its middle, on a line from between the shoulders at an angle and at a share of the arm's length, so the place fits every body and ball. The angles of these lines, the hinge of 50 and 45 degrees and the default knees of 60 degrees are choices of this template, because the source names the positions without angles. The compiler finds the speed of the throw from the ball's own rebound and the seconds until the catch.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

One case slams a 4 kg ball twice and catches it. It asks for every stated length of time, hips behind the feet and above the ball at the bottom and at the throw, a ball above and behind the crown with the heels off the floor, both palms on the ball in nine positions, one bounce before the catch, and feet that keep their places. The other throws a ball that does not bounce, and asks that it lies on the floor as the performer stands up without it.

Unproven: the cases and the unit test are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/exercise/AutoMovieMotionHumanLoaded.ts#AutoMovieMotionHumanLoaded.turkishGetUp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The windows of the back, the seat, the free heel, the free hand, the free knee and the planted foot state which parts carry the body between the positions, and one reach holds the weight up. The National Strength and Conditioning Association's excerpt describes the planted foot, the rise to sitting onto the free hand, the hips lifted until the free side is one line from the ankle to the shoulder, the free knee set down under the hips, the trunk raised over it, the step to standing and the same way back. The American Council on Exercise (exercise 388) describes the same steps, the free leg 45 degrees out and the arm straight overhead throughout.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The arm has no angle against the trunk: its palm is asked for straight above its own shoulder in every position, at a share of the performer's arm. The shares of the way at which the positions come, and the angles of the trunk and the free limbs between the positions the sources describe, are choices of this template. The compiler finds the hips from the parts on the floor. The left side is the mirrored right one.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

One case for each side lies down with an 8 kg dumbbell, stands up and lies down again. They ask for the order of all ten positions, a weight in its hand all the time and within 15 degrees of plumb over its shoulder in every position, a planted foot that never moves, the free hand and the free knee on the floor in their parts of the way and the hand off it in between, a straight free side in the bridge, a square planted knee and an upright trunk in the half kneel, and straight legs on both feet at the top.

Unproven: the cases and the unit test are written, not run. Repair: run them when the engine is finished.

- satisfied: false
