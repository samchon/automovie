/**
 * The affordance ids of a car `AutoMovieArchetypeCar` builds; a class lacks the
 * ids of the parts it does not have:
 *
 * - `driverDoor`, `passengerDoor`, and on a sedan, a hatchback and a pickup
 *   `rearLeftDoor`, `rearRightDoor`: the side doors' hinges at their front
 *   edges; a positive travel swings a door outward.
 * - `driverDoorHandle`, `passengerDoorHandle`, `rearLeftDoorHandle`,
 *   `rearRightDoorHandle`: the outside handles, each riding its door.
 * - `driverAperture`, `passengerAperture`, `rearLeftAperture`,
 *   `rearRightAperture`: the door openings, passed through into the car.
 * - `rearLeftSill`, `rearRightSill`: the bounded floor strip at each rear
 *   opening.
 * - `driverWindow`, `passengerWindow`, `rearLeftWindow`, `rearRightWindow`: each
 *   door's glass, sliding down into it, riding the door; and
 *   `driverWindowOpening` and the rest, the opening above the glass, its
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
 *   `wheel` by its Ackermann angle, so the
 *   inner wheel of a turn steers more than the outer; a `wheel` articulation
 *   because a road wheel steers to either side of straight, which a `knob`'s
 *   range from 0 does not allow; each rides its wheel's suspension.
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
 * - `cargoLeftDoor`, `cargoRightDoor`: a van's two rear doors, meeting at the
 *   middle. Each pivots at the outer edge of its inner face and swings
 *   outward through 180 degrees.
 * - `cargoLeftDoorHandle`, `cargoRightDoorHandle`: their outside handles near
 *   the middle, each riding its door.
 * - `tailgate`, `bed`: a pickup's tailgate, a positive travel lowering it, and
 *   the bed's floor.
 * - `tailgateGrip`: a hook grip on the middle of the pickup tailgate's top edge
 *   on its outer face, `+Y` back toward the opener and `+X` along the edge,
 *   riding `tailgate`.
 *
 * Each grip's `aperture` is its leaf's thickness and its `length` a door
 * handle's.
 *
 * `leftSteeringGrip` is the rim's left side and `bonnetPerch` the front edge
 * of the bonnet to perch on, both on every car. A car with a `cockpit` adds
 * the pedals `brakePedal` and, with a manual gearbox, `clutchPedal`; the
 * `hornPad` button, the `ignition` knob and the `turnSignalStalk` hinge; the
 * `gearSelector` and `parkingBrake` hinges with the grips `gearKnob` and
 * `parkingBrakeGrip`; the `rearviewMirror`, `driverSideMirror` and
 * `passengerSideMirror` faces; per side door an `...InteriorDoorLatch`
 * trigger; and per seat a `...SeatbeltAnchor`, `...SeatbeltTongue` and
 * `...SeatbeltBuckle`.
 */
export type CarAffordance =
  | "leftSteeringGrip"
  | "bonnetPerch"
  | "brakePedal"
  | "clutchPedal"
  | "hornPad"
  | "ignition"
  | "turnSignalStalk"
  | "gearSelector"
  | "gearKnob"
  | "parkingBrake"
  | "parkingBrakeGrip"
  | "rearviewMirror"
  | "driverSideMirror"
  | "passengerSideMirror"
  | "driverInteriorDoorLatch"
  | "passengerInteriorDoorLatch"
  | "rearLeftInteriorDoorLatch"
  | "rearRightInteriorDoorLatch"
  | "driverSeatbeltAnchor"
  | "driverSeatbeltTongue"
  | "driverSeatbeltBuckle"
  | "passengerSeatbeltAnchor"
  | "passengerSeatbeltTongue"
  | "passengerSeatbeltBuckle"
  | "rearSeatbeltAnchor"
  | "rearSeatbeltTongue"
  | "rearSeatbeltBuckle"
  | "driverDoor"
  | "passengerDoor"
  | "rearLeftDoor"
  | "rearRightDoor"
  | "driverDoorHandle"
  | "passengerDoorHandle"
  | "rearLeftDoorHandle"
  | "rearRightDoorHandle"
  | "driverAperture"
  | "passengerAperture"
  | "rearLeftAperture"
  | "rearRightAperture"
  | "rearLeftSill"
  | "rearRightSill"
  | "driverWindow"
  | "passengerWindow"
  | "rearLeftWindow"
  | "rearRightWindow"
  | "driverWindowOpening"
  | "passengerWindowOpening"
  | "rearLeftWindowOpening"
  | "rearRightWindowOpening"
  | "driverSeat"
  | "passengerSeat"
  | "rearSeat"
  | "driverSeatBack"
  | "passengerSeatBack"
  | "rearSeatBack"
  | "wheel"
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
  | "slidingAperture"
  | "cargo"
  | "cargoLeftDoor"
  | "cargoRightDoor"
  | "cargoLeftDoorHandle"
  | "cargoRightDoorHandle"
  | "tailgate"
  | "tailgateGrip"
  | "bed";
