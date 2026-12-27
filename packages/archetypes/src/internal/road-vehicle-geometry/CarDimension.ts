/**
 * The free dimensions of a car `AutoMovieArchetypeCar` builds, metres unless
 * stated; a class lacks those of the parts it does not have:
 *
 * - `length`, `width`, `height`, `wheelbase`: the car's overall sizes. The length holds
 *   every part that projects to the front or the rear, so the lenses and a van's rear door
 *   handles too. The width holds the side doors and their handles, and the mirrors alone
 *   stand out beyond it.
 * - `wheelDiameter`: a road wheel with its tyre; `tyreWidth`: the tyre's section
 *   width; `wheelInset`: the hub cap inside the body's side.
 * - `frontWheelhouse`, `rearWheelhouse`: a wheelhouse's depth from the body's
 *   side; `wheelClearance`: the tread to the wheel arch at full bump.
 * - `floorHeight`: the cabin floor's height, except a van's; `beltHeight`: the
 *   side windows' lower edge, except a pickup's; `windowHeight`: their opening.
 * - `bonnetDrop`: the bonnet's leading edge below the belt line; `bumperTop`: the
 *   front bumper's upper edge.
 * - `doorAxle`: the front axle to the front door's hinge edge; `frontDoor`: that
 *   door's length, except a van's; `rearDoorAxle`: the rear door's trailing edge
 *   to the rear axle, in a sedan and a hatchback; `rearDoorCut`: the rear door's
 *   edge over the wheel from upright, degrees; `rearWindowTravel`: how far a rear
 *   window goes down.
 * - `pillarSeat`: the front seating reference point ahead of the middle pillar,
 *   and `rearSeatPillar`: the rear one ahead of the rear doors' trailing edge, in
 *   a sedan and a hatchback; `rowPitch`: from the one to the other in a pickup;
 *   `footwell`: from the front one to the firewall.
 * - `occupantOffset`: the driver's centre line from the car's; `footOffset`: the
 *   right foot's from the driver's; `footLength`: heel to ball of the foot.
 * - `steeringAft`, `steeringHeight`: the steering wheel's centre behind the ball
 *   of the foot and above the heel.
 * - `latchPull`, `hornPress`, `buttonPress`, `gearSwing`, `parkingSwing`: the
 *   travels of a cockpit's door latches, horn, start and parking brake buttons,
 *   gear selector to either side and parking brake lever, the last two degrees.
 * - `seatHeight`: the seating reference point above the heel's rest, SAE J1100's
 *   H30.
 * - `steeringDiameter`: the steering wheel's rim.
 * - `steeringAngle`: the steering wheel's plane from upright, degrees.
 * - `steeringRatio`: steering wheel turn over road wheel turn, a ratio.
 * - `lockTurns`: steering wheel turns from lock to lock, a count.
 * - `doorSwing`: a side door's widest opening, degrees.
 * - `pedalTravel`: how far a pedal is pressed.
 * - `bonnetSwing`: the bonnet's widest opening, degrees.
 * - `recline`: how far a seat back reclines from its upright setting, degrees.
 * - `bumpTravel`, `droopTravel`: each road wheel's suspension travel from rest,
 *   up toward the chassis and down away from it.
 * - `bootSwing`: a boot lid's or tailgate's widest opening, degrees; a sedan and
 *   a hatchback.
 * - `sideDoorWidth`, `sideDoorHeight`: a van's sliding door opening; `sideStep`:
 *   the step at it, the van's cabin floor; `cargoFloor`: the cargo floor's
 *   height; `loadLength`: the cargo floor's length to the bulkhead.
 * - `bedLength`, `bedWidth`, `bedDepth`, `bedFloor`: a pickup bed's floor length,
 *   inside width and depth, and its floor's height; its rail, at the floor's
 *   height plus its depth, is the pickup's belt line.
 * - Front overhang runs from the bumper to the centre of the front axle.
 * - The pedal plane rises forward from the floor in degrees. Seat aft measures
 *   how far the seating reference point lies behind the ball of the foot.
 * - `hipAboveSeat`: the occupant's seating reference point above the cushion,
 *   less than `seatHeight`; it places the cushion of every row.
 * - `mass`: kerb mass, kilograms.
 *
 * @reference [ISO/R 612:1967](https://cdn.standards.iteh.ai/samples/936/2063ba0927184d0daab4ea72670ece6b/ISO-R-612-1967.pdf):
 *   definition 11, the length between two planes that contain "any parts projecting to
 *   front or rear". Of the devices that Regulation (EU) 1230/2012, Annex I, Appendix 1,
 *   Table I leaves out of it, no car here has any but its mirrors. Definition 15, the
 *   width with "any lateral projections of fixed parts (wheelhubs, door-handles, fenders,
 *   etc.)" and without the driving mirror.
 */
export type CarDimension =
  | "length"
  | "width"
  | "height"
  | "wheelbase"
  | "wheelDiameter"
  | "tyreWidth"
  | "wheelInset"
  | "frontWheelhouse"
  | "rearWheelhouse"
  | "wheelClearance"
  | "floorHeight"
  | "beltHeight"
  | "bonnetDrop"
  | "bumperTop"
  | "windowHeight"
  | "doorAxle"
  | "frontDoor"
  | "rearDoorAxle"
  | "rearDoorCut"
  | "rearWindowTravel"
  | "pillarSeat"
  | "rearSeatPillar"
  | "rowPitch"
  | "footwell"
  | "occupantOffset"
  | "footOffset"
  | "footLength"
  | "steeringAft"
  | "steeringHeight"
  | "latchPull"
  | "hornPress"
  | "buttonPress"
  | "gearSwing"
  | "parkingSwing"
  | "seatHeight"
  | "seatAft"
  | "hipAboveSeat"
  | "pedalPlane"
  | "steeringDiameter"
  | "steeringAngle"
  | "steeringRatio"
  | "lockTurns"
  | "doorSwing"
  | "pedalTravel"
  | "bonnetSwing"
  | "recline"
  | "bumpTravel"
  | "droopTravel"
  | "bootSwing"
  | "sideDoorWidth"
  | "sideDoorHeight"
  | "sideStep"
  | "cargoFloor"
  | "loadLength"
  | "bedLength"
  | "bedWidth"
  | "bedDepth"
  | "bedFloor"
  | "frontOverhang"
  | "mass";
