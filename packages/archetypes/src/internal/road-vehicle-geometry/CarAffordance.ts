/**
 * The affordance ids of a car `AutoMovieArchetypeCar` builds; a class lacks the
 * ids of the parts it does not have:
 *
 * - `driverDoor`, `passengerDoor`, and on a sedan, a hatchback and a pickup
 *   `rearLeftDoor`, `rearRightDoor`: the side doors' hinges at their front
 *   edges; a positive travel swings a door outward.
 * - `driverDoorGrip`, `passengerDoorGrip`, `rearLeftDoorGrip`,
 *   `rearRightDoorGrip`: the outside handles, each riding its door.
 * - `driverAperture`, `passengerAperture`, `rearLeftAperture`,
 *   `rearRightAperture`: the door openings, passed through into the car.
 * - `rearLeftSillEdge`, `rearRightSillEdge`: the bounded floor strip at each rear
 *   opening.
 * - `driverWindow`, `passengerWindow`, `rearLeftWindow`, `rearRightWindow`: each
 *   door's glass, sliding down into it, riding the door; and
 *   `driverWindowMouth` and the rest, the opening above the glass, its
 *   threshold riding the glass's top edge, clear to `height` with the glass
 *   fully down.
 * - `driverSeat`, `passengerSeat`, and except in a van `rearSeat`: the seats,
 *   facing forward; `driverSeatBack` and the rest, each back's reclining hinge,
 *   a positive travel tipping it back; absent where `recline` is 0, a back that
 *   does not recline.
 * - `wheel`: the steering wheel, its axis toward the driver; its travel is half
 *   the lock-to-lock turn to either side, positive to the left.
 * - `frontLeftWheel`, `frontRightWheel`: the front road wheels' steering, each
 *   about the upright through its centre, positive to the left, following
 *   `wheel` by its Ackermann angle, so the inner wheel of a turn steers
 *   more than the outer; each rides its wheel's suspension.
 * - `frontLeftSuspension`, `frontRightSuspension`, `rearLeftSuspension`,
 *   `rearRightSuspension`: each road wheel's vertical suspension travel on the
 *   chassis, a slider running up along its frame's `+X`, a positive travel
 *   lifting the wheel toward the chassis by up to `bumpTravel` and a negative
 *   one dropping it by up to `droopTravel`.
 * - `frontLeftSpin`, `frontRightSpin`, `rearLeftSpin`, `rearRightSpin`: each road
 *   wheel's roll about its axle, a positive travel rolling it forward, the
 *   front pair riding their steering, the rear pair their suspension.
 * - `rightSteeringGrip`: the steering wheel's right rim, carried by the wheel's
 *   turn.
 * - `driverLeftRest`, `passengerLeftRest`, `passengerRightRest`: named sole
 *   contact points on the front cabin floor.
 * - `accelerator`: the accelerator pedal under the driver's right foot.
 * - `bonnet`: the bonnet's hinge at its rear edge; a positive travel lifts its
 *   front.
 * - `wiper`, `passengerWiper`: the hinges of the two windscreen wipers, which rest
 *   along the screen's foot; a positive travel swings them up the glass toward the
 *   driver's side, and the passenger's follows the driver's.
 * - `bonnetGrip`: a hook grip on the middle of the bonnet's leading edge, `+Y`
 *   ahead toward the opener and `+X` along the edge, riding `bonnet`.
 * - `boot`, `load`: a sedan's boot lid or a hatchback's tailgate, a positive
 *   travel lifting it, and the boot's floor.
 * - `bootGrip`: a hook grip on the middle of the lid's free edge, `+Y` back
 *   toward the opener and `+X` along the edge, riding `boot`: a sedan lid's
 *   rear edge, a hatchback tailgate's bottom edge on its outer face.
 * - `slidingDoor`, `slidingAperture`, `cargo`: a van's sliding side door on the
 *   kerb side, running back along `+X` of its frame, the opening it clears, and
 *   the cargo floor.
 * - `slidingDoorOut`: how far that door has come out of its opening, which
 *   follows `slidingDoor` and is never moved by itself.
 * - `slidingDoorGrip`: its outside handle near its front edge, riding it.
 * - `cargoLeftDoor`, `cargoRightDoor`: a van's two rear doors, meeting at the
 *   middle. Each pivots at the outer edge of its inner face and swings
 *   outward through 180 degrees.
 * - `cargoLeftDoorGrip`, `cargoRightDoorGrip`: their outside handles near
 *   the middle, each riding its door.
 * - `tailgate`, `inside`: a pickup's tailgate, a positive travel lowering it, and
 *   the bed's floor.
 * - `tailgateGrip`: a hook grip on the middle of the pickup tailgate's top edge
 *   on its outer face, `+Y` back toward the opener and `+X` along the edge,
 *   riding `tailgate`.
 *
 * Each grip's `aperture` is its leaf's thickness and its `length` a door
 * handle's.
 *
 * On every car also:
 *
 * - `leftSteeringGrip`, `topSteeringGrip`: the steering wheel's left and upper
 *   rim, as `rightSteeringGrip`.
 * - `passengerSeatBackTop`: the top of the front passenger's seat back, which
 *   reclines with it.
 * - `perchEdge`: the bonnet's front edge to perch on, riding `bonnet`.
 *
 * With a `cockpit`:
 *
 * - `brakePedal`, and with a manual gearbox `clutchPedal`: the pedals to the
 *   left of the accelerator, pressed square to their pads.
 * - `hornPad`: the button in the middle of the steering wheel, riding `wheel`.
 * - `turnSignalStalk`: the stalk to the left of the column, turning about it; a
 *   positive travel moves its tip down, a negative one up. `turnSignalGrip`
 *   is its tip between the fingers.
 * - `ignition`: the key's knob on the column's right side, a positive travel
 *   turning it counterclockwise as the driver sees it; with `start: "button"`
 *   the `startButton` pressed in its place.
 * - `gearSelector`: the gear lever's hinge on the console, a positive travel
 *   moving it forward; `gearKnob` is its knob under the palm.
 * - `parkingBrake`: the lever's hinge on the console, a positive travel raising
 *   it; `parkingBrakeGrip` is its sleeve, `+X` forward along it. With
 *   `parkingBrake: "button"` the `parkingBrakeButton` stands there instead.
 * - `rearviewMirror`, `driverSideMirror`, `passengerSideMirror`: the glasses,
 *   `+Y` out of each toward the rear.
 * - `driverInteriorDoorLatch` and the rest, one per side door: the lever inside
 *   the door, pulled into the cabin by the fingers behind it, riding the door.
 * - Per seat `...SeatbeltAnchor`, the guide on the body beside it,
 *   `...SeatbeltLowerAnchor`, the webbing's fixed end by the floor,
 *   `...SeatbeltTongue`, the place below the guide where the `mouth` of an
 *   `AutoMovieArchetypeSeatbeltTongue` rests, `...SeatbeltBuckle`, the mouth at
 *   the seat's other edge that takes its `tip`, and `...SeatbeltRelease`, the
 *   button beside the mouth; the rear bench has a left and a right belt, and a
 *   van only the front pair. The webbing is no part of the car.
 */
export type CarAffordance =
  | "leftSteeringGrip"
  | "topSteeringGrip"
  | "passengerSeatBackTop"
  | "perchEdge"
  | "brakePedal"
  | "clutchPedal"
  | "hornPad"
  | "ignition"
  | "startButton"
  | "turnSignalStalk"
  | "turnSignalGrip"
  | "gearSelector"
  | "gearKnob"
  | "parkingBrake"
  | "parkingBrakeGrip"
  | "parkingBrakeButton"
  | "rearviewMirror"
  | "driverSideMirror"
  | "passengerSideMirror"
  | "driverInteriorDoorLatch"
  | "passengerInteriorDoorLatch"
  | "rearLeftInteriorDoorLatch"
  | "rearRightInteriorDoorLatch"
  | "driverSeatbeltAnchor"
  | "driverSeatbeltLowerAnchor"
  | "driverSeatbeltTongue"
  | "driverSeatbeltBuckle"
  | "driverSeatbeltRelease"
  | "passengerSeatbeltAnchor"
  | "passengerSeatbeltLowerAnchor"
  | "passengerSeatbeltTongue"
  | "passengerSeatbeltBuckle"
  | "passengerSeatbeltRelease"
  | "rearLeftSeatbeltAnchor"
  | "rearLeftSeatbeltLowerAnchor"
  | "rearLeftSeatbeltTongue"
  | "rearLeftSeatbeltBuckle"
  | "rearLeftSeatbeltRelease"
  | "rearRightSeatbeltAnchor"
  | "rearRightSeatbeltLowerAnchor"
  | "rearRightSeatbeltTongue"
  | "rearRightSeatbeltBuckle"
  | "rearRightSeatbeltRelease"
  | "driverDoor"
  | "passengerDoor"
  | "rearLeftDoor"
  | "rearRightDoor"
  | "driverDoorGrip"
  | "passengerDoorGrip"
  | "rearLeftDoorGrip"
  | "rearRightDoorGrip"
  | "driverAperture"
  | "passengerAperture"
  | "rearLeftAperture"
  | "rearRightAperture"
  | "rearLeftSillEdge"
  | "rearRightSillEdge"
  | "driverWindow"
  | "passengerWindow"
  | "rearLeftWindow"
  | "rearRightWindow"
  | "driverWindowMouth"
  | "passengerWindowMouth"
  | "rearLeftWindowMouth"
  | "rearRightWindowMouth"
  | "driverSeat"
  | "passengerSeat"
  | "rearSeat"
  | "driverSeatBack"
  | "passengerSeatBack"
  | "rearSeatBack"
  | "wheel"
  | "wiper"
  | "passengerWiper"
  | "frontLeftWheel"
  | "frontRightWheel"
  | "frontLeftSuspension"
  | "frontRightSuspension"
  | "rearLeftSuspension"
  | "rearRightSuspension"
  | "frontLeftSpin"
  | "frontRightSpin"
  | "rearLeftSpin"
  | "rearRightSpin"
  | "rightSteeringGrip"
  | "driverLeftRest"
  | "passengerLeftRest"
  | "passengerRightRest"
  | "accelerator"
  | "bonnet"
  | "bonnetGrip"
  | "boot"
  | "bootGrip"
  | "load"
  | "slidingDoor"
  | "slidingDoorOut"
  | "slidingDoorGrip"
  | "slidingAperture"
  | "cargo"
  | "cargoLeftDoor"
  | "cargoRightDoor"
  | "cargoLeftDoorGrip"
  | "cargoRightDoorGrip"
  | "tailgate"
  | "tailgateGrip"
  | "inside";
