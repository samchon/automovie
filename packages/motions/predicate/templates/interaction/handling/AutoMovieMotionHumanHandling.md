# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.pickUpCuts

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A table of the windows in which a pick-up may be cut. It plays nothing.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Each window is an instant of the action. A carrier allows a cut from the closed grip on.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The test beside the file asks for a fresh table on each call. No case cuts a pick-up and asks for a grip that lasts.

# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.putDownCuts

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A table of the window in which a placement may be cut. It plays nothing.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The window opens at the release, which the description says.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The test beside the file asks for a fresh table on each call. No case cuts a placement and asks for open fingers.

# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.pickUp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `gripOn` that takes custody at the handle, with a stage straight up and a stage to the carrying place.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The handle, the hand and the lift are parameters, and a lift of zero leaves both stages out. An omitted length is timed by the compiler, and an omitted `gripClosed` is no wait, as its description says.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `handling-put-down-right` and `-left` play it and ask for a grip on the carton from `gripClosed`. Many other cases enter through it. The height of the lift and the carrying posture are not asked by name.

# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.takeFromCarrier

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `pickUp` under its own name, with the cuts of a carrier.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The parameters are those of `pickUp`.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `handling-take-from-carrier` asks for a needle that does not move before the closure and that has risen by the end. An extraction from a real carrier is not played.

# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.putDown

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `custodyPlace` on a mark in the world, on a bone or at a socket of another prop.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The target, both straight distances and the seconds of the opening are parameters, and the compiler times an omitted carry or release. On a mark without a heading the prop may turn about the vertical.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The test beside the file asks for a carton at rest before the fingers open. The cases of `putDownPlaying` play the same declaration. A placement on a bone or at a socket has to be asked for.

# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.putDownPlaying

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The play of `putDown`, unchanged.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The parameters of `putDown` pass through.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `handling-put-down-right` and `-left` ask for a grip until `placed`, for the order of the instants and for an empty hand at the end. The place of the carton on its mark is not asked.

# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.putDownAperture

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `custodyPlace` at a socket with a stage at each stated site before, at and after the opening.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The sites, the retreat and the seconds of the opening are parameters. The compiler times an omitted carry, release or segment.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays it. The test beside the file asks for a refusal of a receiver that is not staged. A case has to ask for the prop at each site in order and free of the walls.

# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.pour

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `reachArm` that holds the lip above the mouth, upright, tipped and upright again, with one `custodyCarry`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The vessels, the hand, the tilt, the gap and the five lengths are parameters. The sites `lip` and `mouth` are named in the template.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `handling-pour-into-cup` asks for a lip within the gap and 1 centimetre of the mouth at both ends of the flow, for a grip throughout and for a pitcher that returns. The tilt and the liquid are not asked.

# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.drawFromCarrier

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `withdraw` from the seat of the carrier to its opening.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The carrier, its sites and the hands are parameters. The compiler times an omitted duration.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays it by this name. The tests beside the file ask for a refusal of a carrier that is not staged and for a sheath that keeps its hand. A case has to ask for a prop that leaves along the opening.

# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.bring

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `reachArm` of a held site to its target and one `custodyCarry` for each hand that is given.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The sites, their targets, the width and the hold are parameters. The compiler times an omitted approach by the slower hand.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `handling-bring-needle-tips` asks for both tips on their marks at `brought` and at the end.

# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.play

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Hand.voice` of the score, with an optional support on the lap or a strap and an optional pedal.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The instrument, the score, the support, the pedal and the duration are parameters. The score times the approach and the passage.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays it. The tests beside the file ask for the authored score and for one fingering request. A case has to ask for a fingertip on each key at its onset.

# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.harp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The play of `play` on strings with the prefix `string`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The harp and the passage are parameters. The names of the sites are those the description of the prop gives.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays it. The test beside the file asks for the authored passage on the harp. A case has to ask for a finger at each string.
