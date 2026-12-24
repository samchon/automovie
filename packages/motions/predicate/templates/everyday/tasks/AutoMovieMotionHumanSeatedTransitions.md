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

The case `seated-mount-stool` asks for the seat from `seatContact` and for both feet off the floor and on the footrests from `seated`. No case moves the seat under the sitter, whose pelvis then has to keep its place on it.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions.ts#AutoMovieMotionHumanSeatedTransitions.rise

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.standUp`, which owns the forward lean, the push of the hands and the extension.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The two instants, the total and the push are parameters. Without a push the hands do not bear.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `seated-rise-thighs` and `seated-rise-armrests` ask for the seat until `seatOff`, for the stated instants, for hips that go up by most of a thigh, for the mass over the feet and for the stand. No case asks where the hands push.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions.ts#AutoMovieMotionHumanSeatedTransitions.shift

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.scoot`, and its own measure for each interval the author leaves open.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The distance, the direction and the instants are parameters. An omitted instant is measured by the compiler from this same shift, which the description says.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `seated-shift-right` and `seated-shift-left` ask for hips that go along the seat by the stated length to the stated side, for a seat that bears at both ends and not between them, and for feet that stay.

- satisfied: true

# src/templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions.ts#AutoMovieMotionHumanSeatedTransitions.crossAnkleOverKnee

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One goal of `Reach.leg` lays the end of the shin on the opposite knee and brings the foot back, over a seat and a foot that are required to stay.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The side, the frame at the knee, the travel and the hold are parameters. The leg is found by the reach.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `seated-ankle-over-knee` asks for the ankle on top of the other knee from `ankleContact` to `ankleRelease` for the stated seconds, for the foot back where it stood at `footDown` and for a seat that bears throughout.

- satisfied: true

# src/templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions.ts#AutoMovieMotionHumanSeatedTransitions.seatedHeelBounce

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Foot.bounce` over a seat and feet that are required to stay.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The side, the count, the cadence and the angle are parameters. The first peak comes half a beat after the entry, which is stated in the description and follows from a bounce that starts on the floor.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `seated-heel-bounce` counts the swings of the heel within the stated seconds, asks for its rise at the first peak and for a ball, a seat and another foot that stay.

- satisfied: true
