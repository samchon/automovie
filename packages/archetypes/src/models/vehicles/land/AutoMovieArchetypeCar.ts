import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareCarPart } from "../../../internal/part-templates/land/declareCarPart";

import { CAR_BANDS } from "../../../internal/road-vehicle-geometry/CAR_BANDS";
import { CAR_BODY_REFERENCE } from "../../../internal/road-vehicle-geometry/CAR_BODY_REFERENCE";
import { CAR_BUILD } from "../../../internal/road-vehicle-geometry/CAR_BUILD";
import { CAR_COLORS } from "../../../internal/road-vehicle-geometry/CAR_COLORS";
import type { CAR_MODELS } from "../../../internal/road-vehicle-geometry/CAR_MODELS";
import type { CAR_RANGER_TYRES } from "../../../internal/road-vehicle-geometry/CAR_RANGER_TYRES";
import { CAR_READINGS } from "../../../internal/road-vehicle-geometry/CAR_READINGS";
import { CAR_RECIPE_KINDS } from "../../../internal/road-vehicle-geometry/CAR_RECIPE_KINDS";
import { CAR_RECIPE_UNITS } from "../../../internal/road-vehicle-geometry/CAR_RECIPE_UNITS";
import type { CAR_TRANSIT } from "../../../internal/road-vehicle-geometry/CAR_TRANSIT";
import type { CarAffordance } from "../../../internal/road-vehicle-geometry/CarAffordance";
import type { CarDimension } from "../../../internal/road-vehicle-geometry/CarDimension";
import type { ICarBody } from "../../../internal/road-vehicle-geometry/ICarBody";
import type { ICarBuild } from "../../../internal/road-vehicle-geometry/ICarBuild";
import type { ICarCockpit } from "../../../internal/road-vehicle-geometry/ICarCockpit";
import { createCarArchetype } from "../../../internal/road-vehicle-geometry/createCarArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a car with its doors, windows and lids. */
export namespace AutoMovieArchetypeCar {
  /**
   * Builds a car: a sedan, hatchback, panel van, crew-cab pickup or a body that its
   * author states, such as a coupe, a single-cab pickup or a van with two rows, with
   * doors, windows, a bonnet and a boot, tailgate or sliding door that open, reclining
   * seats, the driver's controls, lamps, and road wheels that steer and spin.
   *
   * The car stands on its wheels with the middle of its wheelbase over the
   * origin, its front toward `+Z`. The driver sits on the side `drive` names;
   * `left` is `+X`. Its affordances include the doors and openings, windows and
   * openings, reclining seats, controls, bonnet and class-specific cargo area.
   * A course rolls the four wheels by their joints and steers the front pair by the
   * steering wheel.
   *
   * Under the bonnet's lid stand the firewall and, unless `engine` is false,
   * the engine. Its windows and its windscreen are opaque, and no class has a
   * pane in its rear.
   *
   * @param params The class, its read model and tyre, the driving side and any
   *   dimension the author fixes.
   * @param seed The seed that picks the model and its tyre and draws every
   *   dimension left free inside its band. Without a seed, a model, tyre or
   *   dimension left free is reported.
   * @returns A declaration including the steering and wheel references.
   */
  export function create(
    params: AutoMovieArchetypeCar.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeCar.Affordance,
    AutoMovieArchetypeCar.Dimension
  > {
    return createCarArchetype(params, seed);
  }

  /**
   * The classes of car: a `sedan`, a `hatchback`, a `van` with a sliding side
   * door and a `pickup` with a bed.
   */
  export type Kind = "sedan" | "hatchback" | "van" | "pickup";

  /**
   * What a car's body has: its rows of seats, and behind them a boot under a lid or a
   * hatch, a load room or a bed. Each class is one of them, and the parts, sizes and
   * catches of a car follow from it.
   */
  export type IBody = ICarBody;

  /** Every class, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = CAR_RECIPE_KINDS;

  /**
   * The estimated cabin floor of a sedan, hatchback and pickup, metres above the
   * ground.
   *
   * It carries the heel's rest, the interior above it and the foot of the door
   * openings, between the rocker's lower edge and the belt line. A van's floor
   * is its `sideStep` instead.
   */
  export const FLOOR: number = CAR_BODY_REFERENCE.floorHeight;

  /**
   * The rocker panel's lower edge above the ground at the middle pillar,
   * metres: 176 mm, the 2018 Honda Accord 1.5T LX's sill height at the
   * B-pillar, measured from the ground to the body's lower edge (NHTSA side
   * impact report M20185302, data sheet 10, p. 21,
   * https://nrd-static.nhtsa.dot.gov/reports/vehdb/v10000/v10100/v10193R001.pdf).
   */
  export const ROCKER: number = CAR_READINGS.rocker;

  /**
   * The belt line, the doors' top edge and the side windows' bottom, above the
   * rocker's lower edge at the middle pillar, metres: 745 mm, the same report's
   * sill height to window bottom sill (data sheet 10). A pickup's belt line is
   * its bed's rail.
   */
  export const BELT: number = CAR_READINGS.belt;

  /**
   * The side windows' opening above the belt line, metres: 413 mm, the same
   * report's front window opening (data sheet 10).
   */
  export const WINDOW: number = CAR_READINGS.window;

  /**
   * The front door's lower leading edge behind the front axle, metres: 578.6
   * mm. The 2023 Honda Accord LX's front axle lies 3992.1 mm ahead of its rear
   * bumper: its 2835 mm wheelbase plus its rear overhang.
   * Its doors' lower leading edges average 3413.5 mm
   * ahead of the same bumper (NHTSA NCAP report NCAP-MGA-23-030, data sheets 1
   * and 12, pp. 6 and 21,
   * https://nrd-static.nhtsa.dot.gov/reports/vehdb/v10000/v15000/v15005R001.pdf).
   */
  export const DOOR_AXLE: number = CAR_READINGS.doorAxle;

  /**
   * The front door's lower leading edge aft of the firewall, metres: 390.5 mm,
   * the 2023 report's firewall (3804) less the mean of its doors' lower leading
   * edges (3409 and 3418) (data sheet 12). With `DOOR_SPAN` and `PILLAR_SGRP` it gives the `footwell`
   * from the seating reference to the firewall, which every class keeps.
   */
  export const DOOR_LEAD: number = CAR_READINGS.doorLead;

  /**
   * The front door's length at its foot, metres: 1155 mm, the same report's
   * mean lower leading edge (3413.5) less its mean lower trailing edge (2258.5)
   * (data sheet 12).
   */
  export const DOOR_SPAN: number = CAR_READINGS.doorSpan;

  /**
   * The driver's seating reference point ahead of the middle pillar, metres:
   * 262 mm. This is the 2018 Accord's driver H-point to B-post striker along
   * the car (M20185302, data sheet 3, p. 13), with the striker taken at the
   * front door's trailing edge, where the door latches to it. SAE J1516 and the
   * sedan package's L6 and H17 place the steering wheel from it. Commercial
   * vehicles anchor the last row to the cab partition instead, reserving
   * space for the full backrest sweep and keeping the same row spacing.
   */
  export const PILLAR_SGRP: number = CAR_READINGS.pillarSeat;

  /**
   * The rear doors' trailing edge behind the front doors' leading edge, metres:
   * 2059 mm, the 2018 Accord's front door leading edge (849 mm) and rear door
   * trailing edge (1210 mm) on either side of the side impact's centreline
   * (M20185302, data sheet 10).
   */
  export const REAR_DOOR: number = CAR_READINGS.rearDoor;

  /**
   * The rear seat's H-point ahead of the rear doors' trailing edge, metres: 203
   * mm, the 2018 Accord's rear passenger H-point to C-post striker along the
   * car (M20185302, data sheet 3), the striker taken at the rear door's
   * trailing edge, where the door latches to it.
   */
  export const REAR_SGRP: number = CAR_READINGS.rearSeat;

  /**
   * The outside door handles' estimated place and length, metres.
   *
   * Each handle's middle lies `drop` below the belt line and `aft` ahead of the
   * door's rear edge. The edge grips of the bonnet, lids and gates share the
   * `length`.
   */
  export const HANDLE: Readonly<IHandle> = CAR_BUILD.handle;

  /**
   * The driver's occupant centreline outboard of the car's centreline, metres:
   * 381 mm (SAE J826, 1995, 5.3.4), mirrored for the front passenger.
   */
  export const OCCUPANT: number = CAR_READINGS.occupant;

  /**
   * The right foot's offset to the right of the occupant's centreline, metres:
   * half the 254 mm between a seated occupant's feet, centre to centre (ISO
   * 6549:1999, 5.7.2.1 and 5.7.1.1.1); the accelerator lies under it.
   */
  export const FOOT: number = CAR_READINGS.foot;

  /**
   * The ball of foot's distance from the accelerator heel point along the pedal
   * plane, metres: 203 mm (SAE J1516, reaffirmed 1990, 3.3.4; ISO 20176:2020 p.
   * vii, consistent with ISO 6549 and SAE J1100, where it replaced an earlier
   * 200 mm).
   */
  export const BALL: number = CAR_READINGS.ball;

  /**
   * The steering wheel's centre aft of the ball of foot, metres: SAE J1100's L6
   * of a typical mid-size sedan, 550 mm (Park, Jones, Ebert, Reed and Hallman
   * 2018, Traffic Injury Prevention 19:825, p. 827).
   */
  export const WHEEL_AFT: number = CAR_READINGS.wheelAft;

  /**
   * The steering wheel's centre above the accelerator heel point, metres: SAE
   * J1100's H17 of the same sedan, 646 mm (Park et al. 2018, p. 827).
   */
  export const WHEEL_HEIGHT: number = CAR_READINGS.wheelHeight;

  /**
   * A pickup's tailgate opening, degrees: it drops to level, held by its stays,
   * a quarter turn from shut by the geometry of a gate hinged at its foot.
   */
  export const TAILGATE: number = CAR_BUILD.opening.tailgate;

  /**
   * The affordance ids; a class lacks the ids of the parts it does not have:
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
   * - `driverWindow`, `passengerWindow`, `rearLeftWindow`, `rearRightWindow`:
   *   each door's glass, sliding down into it, riding the door; and
   *   `driverWindowMouth` and the rest, the opening above the glass, its
   *   threshold riding the glass's top edge, clear to `height` with the glass
   *   fully down.
   * - `driverSeat`, `passengerSeat`, and except in a van `rearSeat`: the seats,
   *   facing forward; `driverSeatBack` and the rest, each back's reclining
   *   hinge, a positive travel tipping it back; absent where `recline` is 0, a
   *   back that does not recline.
   * - `wheel`: the steering wheel, its axis toward the driver; its travel is half
   *   the lock-to-lock turn to either side, positive to the left.
   * - `frontLeftWheel`, `frontRightWheel`: the front road wheels' steering, each
   *   about the upright through its centre, positive to the left, following
   *   `wheel` by its Ackermann angle, so the inner wheel of a
   *   turn steers more than the outer; each rides its wheel's suspension.
   * - `frontLeftSuspension`, `frontRightSuspension`, `rearLeftSuspension`,
   *   `rearRightSuspension`: each road wheel's vertical suspension on the
   *   chassis, a slider running up along its frame's `+X`, a positive travel
   *   lifting the wheel toward the chassis by up to `bumpTravel` and a negative
   *   one dropping it by up to `droopTravel`.
   * - `frontLeftSpin`, `frontRightSpin`, `rearLeftSpin`, `rearRightSpin`: each
   *   road wheel's roll about its axle, a positive travel rolling it forward,
   *   the front pair riding their steering, the rear pair their suspension.
   * - `rightSteeringGrip`: the steering wheel's right rim, carried by the wheel's
   *   turn.
   * - `driverLeftRest`, `passengerLeftRest`, `passengerRightRest`: the places on
   *   the front cabin floor where the seated occupants' soles rest.
   * - `accelerator`: the accelerator pedal under the driver's right foot.
   * - `bonnet`: the bonnet's hinge at its rear edge; a positive travel lifts its
   *   front.
   * - `bonnetGrip`: a hook grip on the middle of the bonnet's leading edge,
   *   `+Y` ahead toward the opener and `+X` along the edge, riding `bonnet`.
   * - `boot`, `load`: a sedan's boot lid or a hatchback's tailgate, a positive
   *   travel lifting it, and the boot's floor.
   * - `bootGrip`: a hook grip on the middle of the lid's free edge, `+Y` back
   *   toward the opener and `+X` along the edge, riding `boot`: a sedan lid's
   *   rear edge, a hatchback tailgate's bottom edge on its outer face.
   * - `slidingDoor`, `slidingAperture`, `cargo`: a van's sliding side door on the
   *   kerb side, running back along `+X` of its frame, the opening it clears,
   *   and the cargo floor.
   * - `slidingDoorOut`: how far that door has come out of its opening, which
   *   follows `slidingDoor` and is never moved by itself.
   * - `slidingDoorGrip`: its outside handle near its front edge, riding it.
   * - `cargoLeftDoor`, `cargoRightDoor`: a van's two rear doors, meeting at the
   *   middle. Each pivots at the outer edge of its inner face and swings
   *   outward through 180 degrees.
   * - `cargoLeftDoorGrip`, `cargoRightDoorGrip`: their outside handles near
   *   the middle, each riding its door.
   * - `tailgate`, `bed`: a pickup's tailgate, a positive travel lowering it, and
   *   the bed's floor.
   * - `tailgateGrip`: a hook grip on the middle of the pickup tailgate's top
   *   edge on its outer face, `+Y` back toward the opener and `+X` along the
   *   edge, riding `tailgate`.
   *
   * - `leftSteeringGrip`: the steering wheel's left rim, as `rightSteeringGrip`.
   * - `perchEdge`: the bonnet's front edge to perch on, riding `bonnet`.
   *
   * What stands shut is held until its channel is above 0, which stands for a pull
   * of its handle: `driverDoorRelease` and the rest, `bonnetRelease`,
   * `bootRelease`, `slidingDoorRelease`, `cargoLeftDoorRelease`,
   * `cargoRightDoorRelease` and `tailgateRelease`.
   *
   * Each edge grip's `aperture` is its leaf's thickness and its `length` a door
   * handle's.
   *
   * Its lamps are dark until a channel lights them, from 0 for off to 1 for on:
   * `headlamps`, `tailLamps`, `brakeLamps`, `indicatorLeft` and `indicatorRight`.
   *
   * With a `cockpit`:
   *
   * - `brakePedal`, and with a manual gearbox `clutchPedal`: the pedals to the
   *   left of the accelerator, pressed square to their pads.
   * - `hornPad`: the button in the middle of the steering wheel, riding `wheel`.
   * - `turnSignalStalk`: the stalk to the left of the column, turning about it;
   *   a positive travel moves its tip down, a negative one up. `turnSignalGrip`
   *   is its tip between the fingers.
   * - `ignition`: the key's knob on the column's right side, a positive travel
   *   turning it counterclockwise as the driver sees it; with `start: "button"`
   *   the `startButton` pressed in its place.
   * - `gearSelector`: the gear lever's hinge on the console, a positive travel
   *   moving it forward; `gearKnob` is its knob under the palm.
   * - `parkingBrake`: the lever's hinge on the console, a positive travel
   *   raising it; `parkingBrakeGrip` is its sleeve, `+X` forward along it. With
   *   `parkingBrake: "button"` the `parkingBrakeButton` stands there instead,
   *   and the channel `parkingBrakeSet` says whether it has set the brake. Set,
   *   the brake holds the rear wheels where they stand.
   * - `rearviewMirror`, `driverSideMirror`, `passengerSideMirror`: the glasses,
   *   `+Y` out of each toward the rear.
   * - `driverInteriorDoorLatch` and the rest, one per side door: the lever
   *   inside the door, pulled into the cabin by the fingers behind it, riding
   *   the door, which it lets go.
   * - Per seat `...SeatbeltAnchor`, the guide on the body beside it,
   *   `...SeatbeltLowerAnchor`, the webbing's fixed end by the floor,
   *   `...SeatbeltTongue`, the place below the guide where the `mouth` of an
   *   `AutoMovieArchetypeSeatbeltTongue` rests, `...SeatbeltBuckle`, the mouth
   *   at the seat's other edge that takes its `tip`, and `...SeatbeltRelease`,
   *   the button beside the mouth; the rear bench has a left and a right belt,
   *   and a van only the front pair. The webbing is no part of the car.
   */
  export type Affordance = CarAffordance;

  /**
   * The free dimensions, metres unless stated; a class lacks those of the parts
   * it does not have:
   *
   * - `length`, `width`, `height`, `wheelbase`: the car's overall sizes.
   * - `wheelDiameter`: a road wheel with its tyre; `tyreWidth`: the tyre's
   *   section width; `wheelInset`: the hub cap inside the body's side.
   * - `frontWheelhouse`, `rearWheelhouse`: a wheelhouse's depth from the body's
   *   side; `wheelClearance`: the tread to the wheel arch at full bump.
   * - `floorHeight`: the cabin floor's height, except a van's; `beltHeight`: the
   *   side windows' lower edge, except a pickup's; `windowHeight`: their
   *   opening.
   * - `bonnetDrop`: the bonnet's leading edge below the belt line; `bumperTop`:
   *   the front bumper's upper edge.
   * - `doorAxle`: the front axle to the front door's hinge edge; `frontDoor`:
   *   that door's length, except a van's; `rearDoorAxle`: the rear door's
   *   trailing edge to the rear axle, in a sedan and a hatchback; `rearDoorCut`:
   *   the rear door's edge over the wheel from upright, degrees;
   *   `rearWindowTravel`: how far a rear window goes down.
   * - `pillarSeat`: the front seating reference point ahead of the middle
   *   pillar, and `rearSeatPillar`: the rear one ahead of the rear doors'
   *   trailing edge, in a sedan and a hatchback; `rowPitch`: from the one to the
   *   other in a pickup; `footwell`: from the front one to the firewall.
   * - `occupantOffset`: the driver's centre line from the car's; `footOffset`:
   *   the right foot's from the driver's; `footLength`: heel to ball of the
   *   foot.
   * - `steeringAft`, `steeringHeight`: the steering wheel's centre behind the
   *   ball of the foot and above the heel.
   * - `latchPull`, `hornPress`, `buttonPress`, `gearSwing`, `parkingSwing`: the
   *   travels of a cockpit's door latches, horn, start and parking brake
   *   buttons, gear selector to either side and parking brake lever, the last
   *   two in degrees.
   * - `seatHeight`: the seating reference point above the heel's rest, SAE
   *   J1100's H30; `hipAboveSeat`: the same point above the cushion, which
   *   places the cushion of every row.
   * - `steeringDiameter`: the steering wheel's rim.
   * - `steeringAngle`: the steering wheel's plane from upright, degrees.
   * - `steeringRatio`: steering wheel turn over road wheel turn, a ratio.
   * - `lockTurns`: steering wheel turns from lock to lock, a count.
   * - `doorSwing`: a side door's widest opening, degrees.
   * - `pedalTravel`: how far a pedal is pressed.
   * - `bonnetSwing`: the bonnet's widest opening, degrees.
   * - `recline`: how far a seat back reclines from its upright setting, degrees.
   * - `bumpTravel`, `droopTravel`: each road wheel's suspension travel from
   *   rest, up toward the chassis and down away from it.
   * - `bootSwing`: a boot lid's or tailgate's widest opening, degrees; a sedan
   *   and a hatchback.
   * - `sideDoorWidth`, `sideDoorHeight`: a van's sliding door opening;
   *   `sideStep`: the step at it, the van's cabin floor; `cargoFloor`: the
   *   cargo floor's height; `loadLength`: the cargo floor's length to the
   *   bulkhead.
   * - `bedLength`, `bedWidth`, `bedDepth`, `bedFloor`: a pickup bed's floor
   *   length, inside width and depth, and its floor's height; its rail, at the
   *   floor's height plus its depth, is the pickup's belt line.
   * - `frontOverhang`: the front of the car to the front wheels' centre, which
   *   the author states where no model's source gives it.
   * - `mass`: kerb mass, kilograms.
   *
   * The sizes of the body and cabin from `wheelInset` to `parkingSwing` take a
   * reference where the author states none: the measures of one sedan that
   * `BELT`, `DOOR_SPAN` and the constants beside them name, and estimated ones.
   */
  export type Dimension = CarDimension;

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    CAR_RECIPE_UNITS;

  /**
   * The parameters: the class, the driving side, and any free dimension of the
   * class that the author states, inside its published range or not.
   */
  export type IParams =
    | ISedanParams
    | IHatchbackParams
    | IVanParams
    | IPickupParams
    | IOwnParams;

  /** A sedan with one of its read models, on its single tyre. */
  export interface ISedanParams extends ISharedParams {
    /** Selects the sedan class. */
    kind: "sedan";

    /** The Corolla or Camry, or the author's own `specimen`; drawn from the seed when absent. */
    model?: "corolla" | "camry" | "specimen";

    /** Never present: a sedan model has a single tyre. */
    tyre?: never;
  }

  /** A hatchback with one of its Jazz or Civic grades, on its single tyre. */
  export interface IHatchbackParams extends ISharedParams {
    /** Selects the hatchback class. */
    kind: "hatchback";

    /** A Jazz or Civic grade, or the author's own `specimen`; drawn from the seed when absent. */
    model?: keyof typeof CAR_MODELS.figures.hatchback | "specimen";

    /** Never present: a hatchback grade has a single tyre. */
    tyre?: never;
  }

  /** A van with one of its Transit models and tyres. */
  export interface IVanParams extends ISharedParams {
    /** Selects the van class. */
    kind: "van";

    /** The Transit Custom L1 or L2, or the author's own `specimen`; drawn from the seed when absent. */
    model?: keyof typeof CAR_MODELS.figures.van | "specimen";

    /** Which of the read model's two tyres; drawn from the seed when absent. A specimen's author states its sizes. */
    tyre?: keyof typeof CAR_TRANSIT.tyres;
  }

  /** A pickup with one of its Ranger models and tyres. */
  export interface IPickupParams extends ISharedParams {
    /** Selects the pickup class. */
    kind: "pickup";

    /** The Ranger 4x2 or 4x4, or the author's own `specimen`; drawn from the seed when absent. */
    model?: keyof typeof CAR_MODELS.figures.pickup | "specimen";

    /** Which of the read model's two tyres; drawn from the seed when absent. A specimen's author states its sizes. */
    tyre?: keyof typeof CAR_RANGER_TYRES;
  }

  /** A car of no class, whose author states its body and each size that no reference gives. */
  export interface IOwnParams extends ISharedParams {
    /** Selects the author's own body. */
    kind: "own";

    /** What the body has. */
    body: IBody;

    /** What it is called, such as `coupe`; `car` when absent. */
    name?: string;

    /** Never present: no model was read of it. */
    model?: never;
    tyre?: never;
  }

  /**
   * The read models, each picked whole for its class:
   *
   * - `jazzElegance`, `jazzAdvance`, `jazzCrosstarAdvance`, `jazzAdvanceSport`,
   *   `civicElegance`, `civicSport`, `civicAdvance`: a hatchback's Honda Jazz
   *   and Civic grades.
   * - `corolla`, `camry`: a sedan's Toyota Corolla and Camry.
   * - `transitL1`, `transitL2`: a van's Ford Transit Custom L1 and L2.
   * - `ranger4x2`, `ranger4x4`: a pickup's Ford Ranger 4x2 and 4x4.
   */
  export type Model =
    | keyof typeof CAR_MODELS.figures.hatchback
    | keyof typeof CAR_MODELS.figures.sedan
    | keyof typeof CAR_MODELS.figures.van
    | keyof typeof CAR_MODELS.figures.pickup;

  /**
   * The tyres a model is offered on: the Transit's R16C and R17C, the Ranger's
   * R17 and R18.
   */
  export type Tyre = keyof typeof CAR_TRANSIT.tyres | keyof typeof CAR_RANGER_TYRES;

  /**
   * The band of each free dimension, by class; a read model's own figures and
   * ranges take precedence over them.
   */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>>>
  > = CAR_BANDS;

  /**
   * What the car is built to beside its dimensions: thicknesses, fittings and
   * controls, metres unless stated.
   */
  export type IBuild = ICarBuild;

  /** The build a car takes where the author states none. */
  export const BUILD: Readonly<IBuild> = CAR_BUILD;

  /**
   * The parts that have a color of their own:
   *
   * - `metal`: the handles, the hub caps, the levers and the steering wheel's spoke.
   * - `trim`: the steering wheel, the pedals, the console and the wheelhouses.
   * - `column`: the steering column and the pedals' guides.
   * - `buckleButtons`: what opens a belt's buckle.
   * - `body`, `doors`, `glass`, `seats`, `tyres`, `engine`: each its own.
   */
  export type Colored =
    | "body"
    | "doors"
    | "glass"
    | "seats"
    | "metal"
    | "trim"
    | "column"
    | "tyres"
    | "engine"
    | "buckleButtons";

  /** The authored colors of a car whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = CAR_COLORS;

  /** An outside door handle's place and length, the shape of `HANDLE`. */
  export interface IHandle {
    /** The handle's middle below the belt line, metres. */
    drop: number;

    /** The handle's middle ahead of the door's rear edge, metres. */
    aft: number;

    /** The handle's length, metres. */
    length: number;
  }

  /** The equipment no car specification gives, which every car must state. */
  export type Installed =
    | "steeringDiameter"
    | "steeringAngle"
    | "pedalPlane"
    | "seatAft"
    | "hipAboveSeat"
    | "pedalTravel"
    | "bonnetSwing"
    | "recline"
    | "bumpTravel"
    | "droopTravel";

  /**
   * The parameters every car class shares: its class, model, tyre, driving side
   * and id, its installed equipment, and a figure for any other dimension, in
   * that dimension's unit.
   *
   * A read model keeps its own figures, so a figure stated for one of them is
   * reported. A `specimen` is a car of no read model, whose author states every
   * size that a read model of its class would give. A dimension left out comes
   * from the chosen model or is drawn from the seed, and is reported where
   * neither has it, unless `measurements` gives it.
   */
  interface ISharedParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Record<Installed, number>,
      Partial<Record<Exclude<Dimension, Installed>, number>> {
    /** Author measurements specific to one offered model; none when absent. */
    readonly measurements?: Partial<Record<Model, Partial<Record<Dimension, number>>>>;
    readonly location?: IAutoMovieCompilerLocation;
    /** Which class, or the author's own body. */
    kind: Kind | "own";

    /** Which read model of the class, or a `specimen`; drawn from the seed when absent. */
    model?: Model | "specimen";

    /**
     * Which of the model's tyres, for a model offered on more than one; drawn
     * from the seed when absent.
     */
    tyre?: Tyre;

    /** Which side the driver sits on; left is `+X`. */
    drive: "left" | "right";

    /** The model's id, unique in a scene; `car` when absent. */
    id?: string;

    /**
     * Adds the brake, gear selector, parking brake, ignition, turn-signal
     * stalk, horn, mirrors, inside door latches and belts, with the clutch for
     * a manual gearbox. Absent, the car has only its wheel and accelerator.
     */
    cockpit?: ICarCockpit;

    /**
     * Whether an engine stands under the bonnet, as in every read model. An
     * electric car states false. Absent: true.
     */
    engine?: boolean;

    /** Replaces figures of {@link BUILD}, each group of them whole. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** Reference installation measurements for each kind, in metres, degrees and kilograms. */
  export const REFERENCE = {
    sedan: {
      drive: "left",
      steeringDiameter: 0.37,
      steeringAngle: 22,
      pedalTravel: 0.05,
      bonnetSwing: 52,
      recline: 28,
      bumpTravel: 0.075,
      droopTravel: 0.08,
      seatHeight: 0.28,
      pedalPlane: 60,
      seatAft: 0.85,
      hipAboveSeat: 0.0975,
      frontOverhang: 0.9,
      steeringRatio: 16,
      lockTurns: 2.4,
      bootSwing: 90,
      wheelDiameter: 0.632,
      measurements: {
        corolla: { height: 1.445, mass: 1360 },
        camry: { length: 4.9, mass: 1580 },
      },
    },
    hatchback: {
      drive: "left",
      steeringDiameter: 0.37,
      steeringAngle: 22,
      pedalTravel: 0.05,
      bonnetSwing: 52,
      recline: 28,
      bumpTravel: 0.075,
      droopTravel: 0.08,
      seatHeight: 0.28,
      pedalPlane: 60,
      seatAft: 0.85,
      hipAboveSeat: 0.0975,
      frontOverhang: 0.84,
      steeringRatio: 16,
      bootSwing: 90,
    },
    van: {
      drive: "left",
      steeringDiameter: 0.37,
      steeringAngle: 22,
      pedalTravel: 0.05,
      bonnetSwing: 52,
      recline: 28,
      bumpTravel: 0.075,
      droopTravel: 0.08,
      seatHeight: 0.28,
      pedalPlane: 60,
      seatAft: 0.85,
      hipAboveSeat: 0.0975,
      lockTurns: 2.4,
      measurements: {
        transitL2: {
          mass: 2100,
          sideDoorHeight: 1.3,
          sideStep: 0.41,
          cargoFloor: 0.58,
          loadLength: 2.79,
        },
      },
    },
    pickup: {
      drive: "left",
      steeringDiameter: 0.37,
      steeringAngle: 22,
      pedalTravel: 0.05,
      bonnetSwing: 52,
      recline: 28,
      bumpTravel: 0.075,
      droopTravel: 0.08,
      seatHeight: 0.28,
      pedalPlane: 60,
      seatAft: 0.85,
      hipAboveSeat: 0.0975,
      lockTurns: 2.4,
      steeringRatio: 16,
      bedDepth: 0.53,
      frontOverhang: 0.9,
    },
  } as const;

  /** Parameters of a car's part: its class, drive side, model, tyre, body, cockpit, colors and sizes. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    readonly kind?: Kind | "own";
    readonly drive?: "left" | "right";
    readonly model?: Model | "specimen";
    readonly tyre?: Tyre;
    readonly body?: IBody;
    readonly engine?: boolean;
    readonly cockpit?: ICarCockpit;
    readonly build?: Readonly<Partial<IBuild>>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * Declare a four-wheeled road car as a part standing at `Y = 0` under the middle of its
   * wheelbase, facing `+Z`.
   *
   * Supports sedan, hatchback, van, pickup and authored `own` bodies with latched side doors,
   * windows, bonnet, rear closure, four rolling suspended wheels, coupled front steering and
   * optional cockpit controls. The contacts `driverSeatBackTop` and `passengerSeatBackTop`
   * stay on the top faces of the front backrests, including when recline is zero.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareCarPart(params);
  }
}
