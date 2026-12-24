# src/templates/activity/exercise/AutoMovieMotionHumanBarbell.ts#AutoMovieMotionHumanBarbell.pushPress

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is one `repeatedExercise` over both soles that passes two positions on the way up: the dip and the straight legs with the weight still on the shoulders. The arms press from there. Catalyst Athletics (exercise 87) describes the dip of the knees alone under a vertical trunk to about a tenth of the body's height and the push of the arms as the legs finish. CrossFit's page describes the same order of legs and arms.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The dip is the author's bend of the knees. The 74 degrees without one follow from the source's tenth: two segments of a quarter of the body's height each lower the hips by half that height times one less the cosine of half the bend. The hips and the ankles over the planted feet are the compiler's. The shares of the lift's seconds are choices of this template.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases ask for hips that sink between 8 and 30 cm before the bar leaves the shoulders, straight knees while it still lies there, an upright trunk, a bar over the head on straight arms at each top, feet that never move and both hands on a level bar. A second case with a shallow dip asks for a shorter way down.

Unproven: the cases and the unit test are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/exercise/AutoMovieMotionHumanBarbell.ts#AutoMovieMotionHumanBarbell.thruster

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Both soles bear through the set. The first repetition starts from the shoulders, and every other one from overhead with the shoulders passed on the way into the squat. On the way up the legs straighten before the bar leaves the shoulders. CrossFit's page describes the start in the rack position, hips below the top of the knees, and a bar that stays connected to the body until the legs lift it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The depth is the author's, 125 degrees when absent, as in the squats of `AutoMovieMotionHumanWorkout`, whose trunk and rack this template takes over. Only the repetition's number decides where it starts. The compiler finds the hips over the feet.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

One case holds a barbell and one a pair of dumbbells. They ask for hips at or below the knees at each bottom, straight legs with the bar still on the shoulders, straight arms over the head at each top, the bar back on the shoulders in the middle of the second descent and the authored seconds of every part.

Unproven: the cases and the unit test are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/exercise/AutoMovieMotionHumanBarbell.ts#AutoMovieMotionHumanBarbell.uprightRow

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is one `repeatedExercise` that lifts first, from long arms before the thighs to raised elbows. Human Kinetics' excerpt from the National Strength and Conditioning Association's technique manual was read through a search summary only: the bar goes up along the abdomen and the chest with the elbows out, and turns between the bottom of the breastbone and the chin.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The two ends of that range are the author's two choices. At the chest the upper arms are level, and the place of the bar follows from them: seven tenths of a forearm below the shoulders, where hands a shoulder apart hang from level upper arms. At the chin the bar has its place under the chin. Both are read on the performer's own body.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases ask for elbows within 15 cm of the shoulders' height with the lower top and above it with the higher one, elbows over the hands, a bar that rises at least 0.35 m and stays within 18 cm of the breastbone's front, and a trunk that does not swing.

Unproven: the cases and the unit test are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/exercise/AutoMovieMotionHumanBarbell.ts#AutoMovieMotionHumanBarbell.sumoDeadlift

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The feet step out one after the other during the entry and back during the release, and both soles bear in between. The movement goes from the stand to the floor and up. The abstract of Escamilla et al. (2000, PubMed 10912892) was read through a search summary only: feet turned out 42 degrees in the wide stance against 14 in the narrow one, and a trunk 5 to 10 degrees more upright.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The stance is the author's number of shoulder widths, which the compiler measures on the performer, and the turn of the feet is the author's angle. The trunk is the 78 degrees that Edington et al. (2018, Sports 6(3):90) measure over a narrow stance less the difference above. The knees' 65 degrees are a choice of this template. The arms hang plumb because they state the trunk's own pitch.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case asks for soles between 0.5 and 0.9 m apart, toes that point outward, hands between the knees, straight arms, discs on the floor at each bottom, hips that rise at least 0.2 m, an upright stand at each top and feet back together at the end.

Unproven: the cases and the unit test are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/exercise/AutoMovieMotionHumanBarbell.ts#AutoMovieMotionHumanBarbell.jerk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Both soles bear through the dip and the drive, a declared flight carries the feet apart, and the front sole and the rear ball land together. After a still moment the front foot comes back and then the rear one. Catalyst Athletics (exercise 60) describes the dip of a tenth of the height, the feet moved quickly into the split as the elbows lock, and the bar held steady before the recovery.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Side, dip and split are the author's. Each foot goes the same share of the performer's leg length, ahead or behind, so the body stays over its mark. The page gives no length and no order of the feet. The 0.4 leg lengths, the front foot first and the bends of 75 and 35 degrees are choices of this template.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases for either front foot ask for a bar on the shoulders until the feet leave the floor, both feet clear of it, a front sole at least 0.4 m ahead of the rear one, a front knee between 55 and 100 degrees, one foot in the air at a time with the front one first, and soles side by side at each top.

Unproven: the cases and the unit test are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/exercise/AutoMovieMotionHumanBarbell.ts#AutoMovieMotionHumanBarbell.cleanAndJerk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It joins the clean of `FLOOR_LIFTS` and the jerk of this namespace in one repetition with a still stand between them, and takes the bar down over the shoulders and the thighs. The National Strength and Conditioning Association's page describes the phases of the clean, and Catalyst Athletics (exercise 60) names the jerk as the second part of this lift.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The clean takes the concentric seconds, and the stand and the jerk take seconds of their own, so each can be set alone. The positions are those of the two lifts and are stated in no second place. The feet of the clean land 1.1 shoulder widths apart, as in the clean of `AutoMovieMotionHumanWorkout`, and the split starts from there.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case asks for all instants of both lifts in their order, the authored seconds of clean, stand, jerk and descent, discs on the floor at each start and end, the bar on the shoulders from the catch to the drive and again on the way down, two flights and the split of the jerk.

Unproven: the cases and the unit test are written, not run. Repair: run them when the engine is finished.

- satisfied: false
