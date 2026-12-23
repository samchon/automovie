# src/templates/carrier/AutoMovieMotionHumanVehicleCabin.ts#AutoMovieMotionHumanVehicleCabin.drive

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A seated ride, a grip on the wheel, a look at the mirror and a driven grip on the selector. `pilot` is the same private form with other names.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Sites, the primary hand, the lever's angle and four durations are given. The wheel's and the vehicle's own movement comes from the vehicle, not from this file.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case drives. The test beside the file checks that the primary grip lasts through the stroke and that a missing cabin is refused. A case has to ask for the hand on a turning wheel and the selector's angle at `recover`.

# src/templates/carrier/AutoMovieMotionHumanVehicleCabin.ts#AutoMovieMotionHumanVehicleCabin.pilot

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The seated form of `drive` with a yoke, an instrument and a throttle.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The throttle's angle is given in its hinge's coordinates, and every duration is given.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays it. The test beside the file asks of the yoke what it asks of the wheel. A case has to ask for the hand on a moving yoke and the throttle's angle at `recover`.

# src/templates/carrier/AutoMovieMotionHumanVehicleCabin.ts#AutoMovieMotionHumanVehicleCabin.seatbeltFastenUnfasten

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Fastening takes the tongue, leads its tip through two places and mounts it in the buckle. Unfastening presses the release with a thumb while the other hand draws the tongue out and mounts it at its rest. A trunk turn and looks at tongue and buckle go along.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The place before the chest is stated relative to the breastbone and the one over the mouth relative to the buckle, each with a given distance. The webbing is not drawn by this act, and its pull on the tongue is not claimed.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The unplayed cases `cabin-belt-fasten` and `cabin-belt-unfasten` ask for the tip ahead of the chest, in the buckle, and the slot back at its rest. Only the driver's belt is staged. The test beside the file checks the mounts, and that the release is down before the tongue moves.

# src/templates/carrier/AutoMovieMotionHumanVehicleCabin.ts#AutoMovieMotionHumanVehicleCabin.ignitionAndControls

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Each control is one hand on one joint: a held drive for key, stalk and lever, a finger press for the start button and a touching reach for the horn. Starting adds a leg reach and a drive for the brake pedal. The other hand may keep a grip on the rim.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Travels and seconds come from the caller, and the presets hold authored numbers. The template picks the sign of a travel from the way the joint counts, and lets the lever down to its own zero instead of an amount.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Six unplayed cases, from `cabin-start-key` to `cabin-parking-brake-off`, ask for the hand on its control and for the pedal, pad, stalk or lever to move. The turn of the key has no promise, because its site stays in place as it turns. Signalling downward and the long horn have no case. The parking brake has no thumb button in the model, so none is pressed.

# src/templates/carrier/AutoMovieMotionHumanVehicleCabin.ts#AutoMovieMotionHumanVehicleCabin.steerAndDrive

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The wheel and the pedals are mechanism drives, the hands are grips or touching reaches on the rim, each foot is a leg reach, and looks and trunk turns come from their own primitives.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The angles of the wheel at each stretch are given. A place of the rim is declared as the top grip turned about the hub by given degrees, so its position is worked out by the compiler. The car's path is not computed or read here.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The unplayed cases `cabin-steer-hand-over-hand` and `cabin-reverse` ask for both grips to go round with the wheel, the pedal to go down, the palm on the other seat's back and the head turned behind. The car stands still in both. On a rim place without a site the digits do not close, and no promise hides that. The clutch has no case.
