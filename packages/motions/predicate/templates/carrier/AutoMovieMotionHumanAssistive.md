# src/templates/carrier/AutoMovieMotionHumanAssistive.ts#AutoMovieMotionHumanAssistive.wheelchairSelfPropel

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The rider sits on the chair by `Base.ride` with both soles on its footplates. For a push or a turn both hands go through one `Reach.both` over a row of `Trunk.lean`. For the brakes a `Mechanism.drive` moves each lever under a `Grip.on`, and one `Trunk.lean` keeps the levers in reach.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

A push and the way back from it last as long as spans of the cycle that the rear wheel publishes, so the compiler reads the seconds from the chair. The number of pushes, the angle of the catch and the arc are the author's. The place a hand passes on its way back is stated in radii of the rim, so it fits a small and a large wheel. The point of the rim for each push is the author's angle less the turns that the spans before it name, a sum of authored shares. The function does not find the number of pushes from the length of a route: its words say so and give the distance of one turn.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `assistive-wheelchair-propel` and `assistive-wheelchair-turn` ask for palms on the chair through each push, for hands off it on the way back, for soles that stay up, for the metres of two turns of the wheel and for an inner rim that stays where it is. `assistive-wheelchair-locks` asks for both hands on the levers, for their way forward and for levers that stay there. No case pulls the inner rim back, lets the brakes off or works one lever after the other; unit tests read those declarations. Slip of the palm on the rim is not judged by a case. Unproven: the cases are written, not run. Repair: play the three ways that have no case, judge the slip, and run them when the engine is finished.

- satisfied: false

# src/templates/carrier/AutoMovieMotionHumanAssistive.ts#AutoMovieMotionHumanAssistive.wheelchairIndependentTransfer

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.support` carries the whole move: the hips on the first seat, slid to its edge and on the second one, both soles on the floor and both palms on the two seats. Where the footplates swing, two `Mechanism.drive` turn them under the soles.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The places of hands and feet, the postures, the depth on the edge, the lift of a foot and the seconds are the author's, some of them offered in `TRANSFER`. A move to the right takes the reflection of the postures by a flag and computes none. The postures of `TRANSFER` state the slant of the trunk and, on the way across, the bend of the knees. They leave out the hips and the ankles, which follow from the seats, the soles and the mover's own legs; the tag at `TRANSFER` says what the fit does with them until then. Whether the wheels are locked or an armrest is out of the way is not asked, and the words above the function say so.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `assistive-transfer-out` and `assistive-transfer-in` ask for both palms and both soles from the brace until the weight is down, for hips off every seat halfway, for at least 35 cm across, for a seat that bears after the landing and, on the way in, for soles on the footplates. They use a dining chair of nearly the same height. The swing of the footplates is read by a unit test alone, and a clearance of the hips over the wheel is not promised. Unproven: the cases are written, not run. Repair: play the swing of the footplates, and run them when the engine is finished.

- satisfied: false

# src/templates/carrier/AutoMovieMotionHumanAssistive.ts#AutoMovieMotionHumanAssistive.whiteCaneSweepWalk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.footwork` places the feet, `Reach.arm` brings the tip of the held cane to its places on the same instants, and `Hand.sequence` lays the index finger along the shaft while the hand keeps the cane.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The steps, the first foot, the distance of the tip ahead, the probe and the seconds are parameters, and the margin, the arc, the stance and the shares of a step are the exported `CANE_WALK`, which an author's own replaces. The function takes shares of a step for the leave, the crossing and the landing and puts the tip a half shoulder width and half the margin to the side across from the foot. The slant of the shaft and the place of the hand are left to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `assistive-cane-constantContact` and `assistive-cane-twoPointTouch` ask for the side of the tip at four landings, for its height as it crosses, for the cane in the hand, for a standing end and, in the second one, for two taps on a riser. The test beside the file asks for the instants shared by foot and tip, for the width and for the arc. That the tip stays on the floor between those instants and that the hand stays before the middle of the body are not asked. Unproven: the cases are written, not run. Repair: judge the tip on the floor all the way and the hand before the body, and run them when the engine is finished.

- satisfied: false
