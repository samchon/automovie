# src/templates/everyday/tasks/AutoMovieMotionHumanLogistics.ts#AutoMovieMotionHumanLogistics.unboxAndPackBox

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The cutter, the contents and the dispenser are each taken by one `Grip.on`, whose stages bring the blade's tip or the roller to its places and which ends in a placement. The thumb moves the blade by `Hand.driveHeld`. Each flap is a `Mechanism.drive` of its hinge with a `Grip.on` that follows its edge. The hand on the box and the palm on the tape are `Reach.arm`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The order of the flaps, the ends of the cut, the places of the roller and the degrees it has turned at each of them are the author's. The roller does not turn by itself as it goes along the box, because no operation ties it to the surface.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `logistics-unbox` asks for a tip that is at least 14 cm from the grip while it cuts and at most 13 cm otherwise, for a cut of at least 27 cm away from the left palm, which stays at least 10 cm from the tip, for both hands on each pair of flaps while they turn, and for a mug that ends on the table. `logistics-pack-and-tape` asks for the lower flaps before the upper ones, for a roller 8 to 13 mm over the lid from edge to edge, and for a left palm that goes at least 22 cm along the lid. The cut in the tape and the strip that stays on the box are not shown.
