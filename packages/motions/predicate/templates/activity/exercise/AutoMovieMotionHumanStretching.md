# src/templates/activity/exercise/AutoMovieMotionHumanStretching.ts#AutoMovieMotionHumanStretching.seatedFold

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.support` sits on the seat and both heels and keys the fold, its hold and the way back to the entered sit.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Pitch and the two flexions of the back are the author's three angles. The knees are held straight as the constant of the long sit.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Here `floor-stretch-seated-fold` checks the order and the length of the hold, both knees straight at `reached` within the refinement angle, and a seated end. How far the trunk comes down is not measured.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/exercise/AutoMovieMotionHumanStretching.ts#AutoMovieMotionHumanStretching.hurdlerStretch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is the seated fold over one straight leg. The other heel leaves the support and its sole meets the inner thigh in a contact of the body with itself while the fold is held.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

How far the bent thigh opens to its side is the author's, and the side decides which leg takes it. The place on the thigh is a named region, and the knee and the turn of the hip follow from the sole on it in the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Here `floor-stretch-hurdler-left` and `-right` check the hold, the straight knee of the named leg, the other sole on its inner thigh through the hold, that leg's knee bent by 60 degrees or more and out to its side, and a seated end.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/exercise/AutoMovieMotionHumanStretching.ts#AutoMovieMotionHumanStretching.pnfHamstring

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One support on the back raises a straight leg to a first angle, holds it through the contraction and lets it go deeper to a second one before it lies down again. The instants are there for a partner's hands.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Both hip angles and all lengths are the author's, and the straight knee is the exercise's constant.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Here `floor-stretch-pnf-hamstring-left` and `-right` check the order from `reachEnd1` to `release`, the hip at the first and at the deeper angle within the refinement angle and the knee kept straight. They play no partner.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/exercise/AutoMovieMotionHumanStretching.ts#AutoMovieMotionHumanStretching.stretch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Both feet stay in one standing support while its keys bend the neck and the head, or the back with both arms raised, hold and return.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The bend is a share of the joints' own range that the author gives, with its sign from the side. The arms' two angles are authored too.

Broken: the arms of the overhead bend can only rise sideways, because an arm raised ahead does not keep its neutral twist. Repair: such a raise in the engine, then a choice of the author. The place is tagged in the source.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Here `stretch-neckSide` and `stretch-overheadSide` check the order, the three seconds of the hold, what the pose shows for its kind and a standing end.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/exercise/AutoMovieMotionHumanStretching.ts#AutoMovieMotionHumanStretching.calfStretch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A long stance built on one `Base.support` puts the stretched leg behind, bends the front knee, inclines the body over it, holds and steps back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The step is the author's number of thigh lengths, negated because it goes behind. The degrees of the front knee and of the incline are authored, and the straight rear knee is what makes it a calf stretch.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `stretch-calf` asks for a foot that leaves the floor, lands at least 40 cm behind and returns to its place, for both feet down in the pose, a straight rear knee and a front one at its authored angle, and three seconds of holding. How far the ankle is stretched and how far the body inclines is not judged.

Unproven: It was refused when it was last tried: the front hip, whose angle the pose leaves open, was held as it was entered, and the front ankle then went past its range. Repair: a fit in which a joint without a stated angle follows from the supports, as the posture type says.

- satisfied: false

# src/templates/activity/exercise/AutoMovieMotionHumanStretching.ts#AutoMovieMotionHumanStretching.trianglePose

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One long stance on `Base.support` opens the pelvis over two straight legs, `Trunk.lean` takes the trunk toward the front foot and `Look.at` follows the upper hand.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Stride, turned foot and lean are the author's. Where the sole stands once the foot has turned is declared as that sole turned about its own heel. The template fixes level arms, straight elbows and knees and a pelvis turned by a right angle, since those are the pose, and gives the lean the direction of the facing.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `stretch-triangle` asks for the step ahead and back, two planted feet and straight knees in the pose, shoulders that lie one ahead of the other and a left palm at least half a metre above the right one. Nothing asks how near the lower hand comes to the shin.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/exercise/AutoMovieMotionHumanStretching.ts#AutoMovieMotionHumanStretching.quadricepsStretch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A `Base.support` that stands on one foot bends the free leg, and `Reach.arm` with `Hand.shape` takes that foot from behind until it goes down again.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The author gives the bend of the knee and the point of the foot as shares of the performer's own range and the hip in degrees. The hand's place is a named region of the performer's own foot with the fingers across it, so where that foot ends up is left to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `stretch-quadriceps` asks for a knee at 130 degrees or more, one foot on the floor throughout and the other off it in the pose, and the palm on the top of the raised foot.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/exercise/AutoMovieMotionHumanStretching.ts#AutoMovieMotionHumanStretching.crossBodyStretch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Two `Reach.arm` goals over the entered stand take one palm across the chest and lay the other on its elbow, both with a hand shape.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

How far across and ahead the palm goes is stated in shoulder half-widths and forearm lengths from the arm's own shoulder. The elbow is a named region that the pressing palm follows.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `stretch-crossBody` asks for a palm beyond the far shoulder, the other palm on the elbow for the three seconds of the hold and a standing end. The pressure is not judged.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false
