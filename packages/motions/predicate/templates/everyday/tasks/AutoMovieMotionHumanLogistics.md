# src/templates/everyday/tasks/AutoMovieMotionHumanLogistics.ts#AutoMovieMotionHumanLogistics.unboxAndPackBox

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The cutter, the contents and the dispenser are each taken by one `Grip.on`, whose stages bring the blade's tip or the roller to its places and which ends in a placement. The thumb moves the blade by `Hand.driveHeld`. Each flap is a `Mechanism.drive` of its hinge with a `Grip.on` that follows its edge. The hand on the box and the palm on the tape are `Reach.arm`. No operation lays or cuts the strip of tape, or parts the seam behind the blade. Repair: when the engine has a strip that is laid along a path and parts at an edge, declare the tape and the seam with it, as the `@todo` of the function says.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The order of the flaps, the ends of the cut and the places of the roller are the author's. A flap is named by its wall, or by a joint and an edge of the author's own box. The degrees the roller has turned at each place are asked of the author, although they follow from its way over the box and its radius. Repair: when the engine rolls a round part on what it touches, `turned` goes, as its `@todo` says.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `logistics-unbox` asks for a tip that is at least 14 cm from the grip while it cuts and at most 13 cm otherwise, for a cut of at least 27 cm away from the left palm, which stays at least 10 cm from the tip, for both hands on each pair of flaps while they turn, the second pair stated by joint and edge, and for a mug that ends on the table. `logistics-pack-and-tape` asks for the lower flaps before the upper ones, for a roller 8 to 13 mm over the lid from edge to edge, and for a left palm that goes at least 22 cm along the lid. The cut in the tape and the strip that stays on the box are not shown.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false
