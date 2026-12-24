# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.pickUp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`Contact.handOver` passes the thing from its place to the holder, `Closing.close` closes the members between the touch and the lift, and `Reach.bring` leads a frame of the thing to where it is carried. The place states how far the thing moves straight off it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Both joins, the seconds, the distance off the place, the members, the goal and the stance are parameters. The template only orders them.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

At two lengths of an arm a cube lies still until it is lifted, stays in the grip, is carried and is then put down elsewhere. The straight way off the place, the members and the stance are not tested. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.takeFromCarrier

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`Contact.handOver` without a giver takes hold while another statement bears the thing, and `Closing.close` closes the members.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The join, the seconds, the members and the stance are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case that draws a cube takes it first and asks for the second at which the grip bears. The members and the stance are not tested. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.putDown

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`Contact.handOver` passes the thing from the holder to its place, `Posture.show` opens the members and `Reach.bring` leads the holder back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Place, distances, seconds, open values and the way back are parameters. A table, a socket and a link that wears the thing are the same join.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

A cube that was picked up comes to its place, stays there when the holder has left, and the holder comes back. A place on a body that moves, the members and the stance are not tested. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.putDownAperture

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`Reach.through` leads a frame of the thing through the places before, in and behind the opening, and the parts of `putDown` follow from there.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The places on the way and their seconds are parameters. No clearance is computed; `Reach.apart` states one where it is wanted.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

A cube passes one place on its way and then lies where it shall. Several places are not tested. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.drawFromCarrier

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`Contact.hold` keeps what the carrier leaves no freedom for, `Reach.bring` leads the thing to where it is free and a second one to where it is carried.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The guide with its open directions, both goals and the seconds are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

A cube is drawn along the open direction of its guide and does not leave it sideways, and is then carried. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.ram

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`Contact.hold` keeps the tool in the passage, and two `Reach.bring` lead it to its deepest place and out. A relation guides what it drives, and a meeting lets both touch.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The guide, both places, the seconds, what is driven with its guide and its law, and the stance are parameters. Where the driven thing stays follows from the touch and from its friction.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

An arm goes into a passage, drives a block before it, and comes out while the block stays where it was driven. A tool that is held, a passage of a body that moves, and the stance are not tested. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.bring

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Reach.bring` for each frame, all from one begin, and one moment at which the last one is there.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Frames, marks, seconds and the common stay are parameters. The common moment is stated by its bounds and is not computed here.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Two arms come to their marks at different seconds and stay there together. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.pour

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Three `Reach.bring` hold the lip over the mouth: upright, tipped and upright again.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Lip, mouth, gap, both attitudes, the stance and the seconds are parameters. What runs out is loose matter of the rig, which the compiler moves.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

A cup on a mast is over the mouth, tipped and upright at the stated seconds. That anything runs out is not tested. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.play

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Contact.press` for each end and one `Contact.bear` for what bears the instrument. The act ends with the last end.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Ends, places, seconds, forces, supports and the stance are parameters. The score is the author's, and no end is chosen here.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Two arms touch their places at their seconds and the act ends with the last touch. Supports, the stance and the force are not tested. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false
