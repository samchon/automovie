# src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.bikeTransfer

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.ride` with a transfer names the race line, the pivot foot and the foot exchange. Mount and dismount are its two modes.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Line, pivot, lift and both times are given. The swing of the leg over the saddle is the compiler's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case mounts a bicycle. The test beside the file reads the declaration in both modes. A case has to ask for grounded soles on one side of the line and a seated or a standing end.

# src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.rollerSkate

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.glide` on runners with a left and a right stroke, then a coast.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Route and the seconds of each push are given, and a crouch only when it is written. A push also covers its foot's return, which is why a stroke ends one phase later than it starts.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case skates; beside the file missing skates are refused. A case has to ask for a push by each foot in turn and a body carried along the route.

# src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.unicycle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A seated `Base.ride` with one live foot plant of the ball on each pedal.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Saddle, pedals and duration are given. The pedals turn by the unicycle's own movement and the legs follow by the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays it; beside the file a missing unicycle is refused. A case has to ask for each ball of the foot on its turning pedal.

# src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.windsurf

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A deck `Base.glide` under a pull and one grip per hand on the boom. The kite and the tow are the same private form with another name for the hold.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Feet, grips, pull and seconds are given. Leaning against the pull is the compiler's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays it; beside the file a missing board is refused. A case has to ask for both hands on the boom from `boomHeld` and both feet on the deck.

# src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.kitesurf

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The deck glide of `windsurf` with its hold named `barHeld`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The direction and size of the kite's pull are the author's, as are the grips on the bar.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays it; beside the file a missing board is refused. A case has to ask for both hands on the bar from `barHeld` with the feet on the board.

# src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.waterSki

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The deck glide of `windsurf` with one ski under each foot and its hold named `towHeld`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Each foot's ski, each grip and the tow's pull are given.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays it; beside the file missing skis are refused. A case has to ask for each foot on its own ski and both hands on the tow from `towHeld`.

# src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.rideElephant

## @evidence .agents/skills/contracts/templates.md#primitive-composition

An astride `Base.ride` and nothing else.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Seat, share of the carrier's movement and duration are given.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays it; beside the file a missing saddle is refused. A case has to ask for the pelvis on the saddle of a walking elephant.

# src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.rideMechanicalBull

## @evidence .agents/skills/contracts/templates.md#primitive-composition

An astride `Base.ride` with one grip on the handle; the other arm is left free.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Handle, hand, approach and duration are given. The bucking comes from the bull and the rider's answer from the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays it; beside the file a missing bull is refused. A case has to ask for the hand on the handle from `handleHeld` while the bull moves.

# src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.mountSeated

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.support` lists the saddle, both soles on the ground and then on their pegs, and both inner thighs on the flanks.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Sites, lift and seconds are given. The base states `balance: "free"` because the saddle and the pegs bear the rider once the soles leave the ground.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `ride-motorcycle-seated` plays it between sitting down and riding and checks that `land` comes after the sit and before the held grips. It refuses until the motorcycle and the transfer times are supplied.

# src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.rideMotorcycle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

An astride `Base.ride` with feet on the pegs and one grip per hand on the bars.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Sites and seconds are given. The rider takes the motorcycle's own lean, stated as a share and an attitude of 0.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays this one, only `rideSeated`; beside the file a missing motorcycle is refused. A case has to ask for both hands on turning bars from `barHeld`.

# src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.rideScooter

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The bar ride of `rideMotorcycle` with a seated posture instead of an astride one.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Floorboard sites, grips and seconds are given, and the lean is the scooter's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays it; beside the file a missing scooter is refused. A case has to ask for both feet on the floorboard and both hands on the bars.

# src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.rideSeated

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A `Base.ride` on a named seat or the carrier's root, with optional footrests and grips that the hands reach within the ride.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Posture, share, duration and approach are given. Without a named seat the rider sits at the carrier's root, as the parameter says.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `ride-motorcycle-seated` rides ten seconds and checks that the hips travel with the motorcycle and that both grips are held at the end. It refuses until its measurements are supplied.
