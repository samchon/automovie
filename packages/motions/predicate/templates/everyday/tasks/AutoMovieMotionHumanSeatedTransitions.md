# src/templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions.ts#AutoMovieMotionHumanSeatedTransitions.sit

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The play of `Everyday.sit` with a policy that says when a rise, a shift or a crossing may follow.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Every parameter goes to the primitive. The template adds only the instants of the policy.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Several feature cases reach their seat with it, and none asks for the seat itself. The tests beside the file ask for bearing from the first contact and for a refusal of a distant seat. A case has to ask for the pelvis on the seat from `seatContact`.

# src/templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions.ts#AutoMovieMotionHumanSeatedTransitions.sitCarried

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The play of `sit` under a name for a seat that moves. The seating operation follows the carrier named in the seat.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Every parameter goes to the primitive, the footrests among them.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays it. A capture case of `everydayActionCases.ts` shows it on a stool, and the test beside the file asks for both feet from the floor onto the footrests. A case has to ask for a pelvis that keeps its place on a moving seat.

# src/templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions.ts#AutoMovieMotionHumanSeatedTransitions.rise

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.standUp`, which owns the forward lean, the push of the hands and the extension.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The two instants, the total and the push are parameters. Without a push the hands do not bear.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `bed-wake-and-rise` ends with it and asks for the standing. The test beside the file asks for a seat released at `seatOff` and for standing at its instant. The push of the hands is not asked.

# src/templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions.ts#AutoMovieMotionHumanSeatedTransitions.shift

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.scoot`, and its own measure for each interval the author leaves open.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The distance, the direction and the instants are parameters. An omitted instant is measured by the compiler from this same shift, which the description says.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays it. A capture case of `everydayPostureCases.ts` asks for hips that move by the distance within 5 mm, and the test beside the file asks for a lifted seat between the two instants.

# src/templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions.ts#AutoMovieMotionHumanSeatedTransitions.crossAnkleOverKnee

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One goal of `Reach.leg` lays the end of the shin on the opposite knee and brings the foot back, over a seat and a foot that are required to stay.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The side, the frame at the knee, the travel and the hold are parameters. The leg is found by the reach.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays it. A capture case of `everydayActionCases.ts` shows it, and the test beside the file asks for an ankle that rises to the knee and returns to its plant. A case has to ask for the shin on the knee during the hold.

# src/templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions.ts#AutoMovieMotionHumanSeatedTransitions.seatedHeelBounce

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Foot.bounce` over a seat and feet that are required to stay.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The side, the count, the cadence and the angle are parameters. The first peak comes half a beat after the entry, which is stated in the description and follows from a bounce that starts on the floor.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays it. A capture case of `everydayActionCases.ts` shows it, and the test beside the file asks for a ball that stays, a seat that does not lift and a still other foot. A case has to count the peaks of the heel.
