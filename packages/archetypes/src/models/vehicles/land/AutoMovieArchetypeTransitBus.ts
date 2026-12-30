import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareTransitBusPart } from "../../../internal/part-templates/land/declareTransitBusPart";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { TRANSIT_BUS } from "../../../internal/road-vehicle-geometry/TRANSIT_BUS";
import { TRANSIT_BUS_COLORS } from "../../../internal/road-vehicle-geometry/TRANSIT_BUS_COLORS";
import { createTransitBusArchetype } from "../../../internal/road-vehicle-geometry/createTransitBusArchetype";
import { TRANSIT_BUS_DRESS } from "../../../internal/vehicle-detail/TRANSIT_BUS_DRESS";
import type { IStandingFittings } from "../../../internal/vehicle-structures/IStandingFittings";
import type { IVehicleBeam } from "../../../internal/vehicle-structures/IVehicleBeam";
import type { IVehicleLenses } from "../../../internal/vehicle-structures/IVehicleLenses";
import type { StandingRailAffordance } from "../../../internal/vehicle-structures/StandingRailAffordance";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Constructs a low-floor city bus with passenger contacts, doors and steering. */
export namespace AutoMovieArchetypeTransitBus {
  /** Height of the shared aisle and doorway thresholds above the road in metres, independent of aisle width. */
  export const FLOOR: number = TRANSIT_BUS.floor;

  /**
   * Builds a rigid low-floor city bus with any number of curbside doorways, two
   * where the author states none, for boarding, standing and
   * seated passenger scenes. The origin is at road height under the center of
   * the body. +Z points forward and −X faces the curb in right-hand traffic.
   * Open either door by advancing its leader to half the doorway width, in
   * metres. Its lamps are dark until the channels `headlamps`, `tailLamps`,
   * `brakeLamps`, `indicatorLeft` and `indicatorRight` light them, from 0 for off to 1
   * for on. The threshold and aisle are level with one another. Board the front
   * door toward +X, travel along the aisle and exit the rear door toward −X.
   *
   * The New Flyer 40-foot Xcelsior supplies the nominal envelope, floor height
   * and wheelbase
   * (https://www.newflyer.com/site-content/uploads/2020/01/NF_Xcelsior_2020-web.pdf).
   * LA Metro's [boarding
   * guide](https://www.metro.net/riding/how-to-ride-metro-bus/) and [rider
   * guide](https://www.metro.net/safety-support/rider-guide/) ground the
   * passenger routes and handhold use. The grasping diameter follows
   * [§1192.29(b)](https://www.access-board.gov/ada/vehicles/subpart-b/).
   *
   * @param params Source location, optional scene id, aisle width and build.
   * @param seed Draws the aisle width in the Xcelsior seat-model range.
   *   Without it an omitted aisle width is reported.
   * @returns The transit bus model declaration.
   */
  export function create(
    params: AutoMovieArchetypeTransitBus.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeTransitBus.Affordance,
    AutoMovieArchetypeTransitBus.Dimension
  > {
    return dressModel(
      createTransitBusArchetype(params, seed),
      params.detail,
      TRANSIT_BUS_DRESS,
    );
  }

  /* Authorable passenger contacts and door controls in the bus frame. */
  /** Source location, optional scene identifier, aisle width and build. */
  export interface IParams extends AutoMovieArchetypeDetail.IOptions {
    /** Where the production declares this model. */
    location?: IAutoMovieCompilerLocation;

    /** Unique in the scene; defaults to `transitBus`. */
    id?: string;

    /**
     * Clear aisle width between the opposing seat cushions, metres. Required
     * without a seed.
     */
    aisleWidth?: number;

    /**
     * Adds an overhead rail with this many hanging straps, and a stop button on
     * the rearmost doorway's stanchion. Absent: the doorway stanchions alone.
     */
    standingFittings?: IStandingFittings;

    /** Adds a fare reader ahead of the front doorway. Absent: none. */
    fareReader?: boolean;

    /** The driver's place and the steering; a group left out is an estimate. */
    cab?: Readonly<Partial<ICab>>;

    /** How the bus is made; a group left out is as in the 40-foot bus. */
    build?: Readonly<Partial<IBuild>>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * How a bus is made, metres unless stated. A station is a place along the bus
   * from its middle, positive toward the front.
   */
  export interface IBuild {
    /** The body's length without its bumpers, and its width. */
    length: number;
    width: number;

    /** Height over the air conditioner on the roof, over the road. */
    height: number;

    /** Height of the floor over the road and of the ceiling over the floor. */
    floor: number;
    ceiling: number;

    /** Thickness of the floor and of the roof. */
    floorThickness: number;
    roofThickness: number;

    /** Thickness of the side walls and of the two ends. */
    wall: number;
    endWall: number;

    /** Height of the side walls' lower edge over the road. */
    skirt: number;

    /** Depth of the floor strip just inside a doorway. */
    threshold: number;

    /** What each bumper adds to the length, its height and how far it starts under the floor. */
    bumper: { length: number; height: number; below: number };

    /** The front axle's station and how far behind it the rear axle lies. */
    axle: { front: number; wheelbase: number };

    /** A tyre's width, its radius and how far it stands in from the body's side. */
    tyre: {
      width: number;
      radius: IAutoMovieModelDeclaration.IExpression<never>;
      inset: number;
    };

    /** A hub's radius, how deep it sits in the tyre and how far it stands proud. */
    hub: { radius: number; inside: number; proud: number };

    /** The closed box over each wheel. */
    housing: IHousing;

    /**
     * The curbside doorways, any number of them. The wall and its windows fill
     * what they leave. A door that meets a wheel housing or its neighbour is
     * reported.
     */
    doorways: readonly IDoorway[];

    /** What every doorway is made to. */
    door: IDoor;

    /**
     * Height of the sills over the floor, at the sides and at the two ends, the
     * longest step from post to post and a post's width.
     */
    window: { sill: number; endSill: number; pitch: number; post: number };

    /**
     * A lamp's size, how far it stands in from the body's side, its lower edge over the
     * floor, the height of the indicator on top of it, a head lamp's beam and the lenses'
     * colours, unlit and lit.
     */
    lamp: {
      width: number;
      height: number;
      depth: number;
      inset: number;
      above: number;
      indicator: number;
      beam: IVehicleBeam;
      lenses: IVehicleLenses;
    };

    /** The air conditioner's width, its length and the station where it starts. */
    cooler: { width: number; length: number; start: number };

    /** A passenger seat. */
    seat: ISeat;

    /** Where the rows of two seats stand. */
    rows: IRows;

    /**
     * The stanchion beside each doorway: its diameter, how far toward the curb
     * it stands from the bus's middle and how far beyond the doorway's edge.
     */
    pole: { diameter: number; across: number; beyondDoor: number };

    /**
     * The overhead rail of `standingFittings`: how far toward the street it
     * hangs from the bus's middle, the stations of its ends and its height over
     * the floor.
     */
    overhead: { across: number; start: number; end: number; height: number };

    /** The post and head of `fareReader`. */
    reader: IReader;

    /** The empty bus, kilograms. */
    mass: number;

    /** The glazing's density as a share of the body's. */
    glassDensity: number;
  }

  /** The closed box over each wheel, metres. */
  export interface IHousing {
    /** Room before and behind a front tyre, and beside it. */
    front: { along: number; across: number };

    /** Room before and behind a rear tyre, and beside it. */
    rear: { along: number; across: number };

    /** Room over a tyre. */
    over: number;

    /** Thickness of its sheet. */
    sheet: number;
  }

  /** A curbside doorway. */
  export interface IDoorway {
    /** Its name, unique on the bus, with which its affordances begin. */
    id: DoorwayId;

    /** Station of its middle. */
    station: number;

    /** Whether its stanchion stands ahead of it, 1, or behind it, -1. */
    pole: -1 | 1;
  }

  /** The names of doorways: `middle1` and on are those between the two ends. */
  export type DoorwayId = "front" | "rear" | `middle${number}`;

  /** The two leaves of a doorway, which slide apart, metres. */
  export interface IDoor {
    /** Width of one leaf, half the doorway's. */
    leaf: number;

    /** Height of the doorway. */
    height: number;

    /** Height of a leaf's lower panel and of the cap over its window. */
    panel: number;
    cap: number;

    /** Thickness of a leaf and how far inside the wall it runs. */
    thickness: number;
    gap: number;
  }

  /** A passenger seat, metres. */
  export interface ISeat {
    /** Height of the cushion's top over the floor. */
    height: number;

    /** Width of the aisle seat, its depth and its back's height. */
    width: number;
    depth: number;
    back: number;

    /** Thickness of the cushion and of the back. */
    cushion: number;
    backThickness: number;

    /** How much narrower the window seat is, clear of the wall. */
    gap: number;

    /** The support under two seats. */
    support: { width: number; depth: number };
  }

  /** The rows of two seats either side of the aisle. */
  export interface IRows {
    /** Stations of the front edges on the street side, any number of rows. */
    street: readonly number[];

    /** Stations of the front edges on the curb side, any number of rows. */
    curb: readonly number[];

    /**
     * Which street row holds the site `seat`, counted from 0. Without such a row
     * the bus has no such site.
     */
    seat: number;
  }

  /** The fare reader on its post, metres. */
  export interface IReader {
    /** How far toward the curb it stands from the bus's middle. */
    across: number;

    /** Its station. */
    station: number;

    /** The post. */
    post: { diameter: number; height: number };

    /** The head on top of the post. */
    head: { width: number; height: number; depth: number };
  }

  /**
   * The driver's place on the street side, ahead of the front axle, metres and
   * degrees.
   */
  export interface ICab {
    /**
     * How far the middle of the front axle steers to either side, degrees. A lock
     * at which a tyre would meet its wheel housing is reported.
     *
     * @exclusiveMinimum 0
     * @exclusiveMaximum 90
     */
    lock: number;

    /**
     * Degrees of the steering wheel for one degree of the axle's middle.
     *
     * @exclusiveMinimum 0
     */
    ratio: number;

    /** How far the driver sits from the bus's middle. */
    across: number;

    /** The raised floor's height over the aisle and its width from the wall. */
    platform: { height: number; width: number };

    /**
     * The steering wheel: its centre ahead of the front axle and over the raised
     * floor, how far ahead of that centre the column stands on the floor, its
     * diameter, its rim's thickness, and the diameters of the column and the
     * spoke.
     */
    wheel: {
      ahead: number;
      height: number;
      foot: number;
      diameter: number;
      rim: number;
      column: number;
      spoke: number;
    };

    /**
     * The two pedals, plates that turn about their heels on the raised floor: how
     * far ahead of the steering wheel's centre the heels stand, how far each
     * pedal's middle lies to the driver's right, the plates' width, length and
     * thickness, their lean over the floor at rest and how far they turn down.
     */
    pedals: {
      ahead: number;
      accelerator: number;
      brake: number;
      width: number;
      length: number;
      thickness: number;
      lean: number;
      travel: number;
    };

    /**
     * The driver's seat: how far its middle lies behind the steering wheel's
     * centre, the cushion's height over the raised floor, its width and depth,
     * its back's height, the thickness of cushion and back, and the pedestal.
     */
    seat: {
      behind: number;
      height: number;
      width: number;
      depth: number;
      back: number;
      cushion: number;
      backThickness: number;
      pedestal: { width: number; depth: number };
    };
  }

  /**
   * The parts that have a color of their own:
   *
   * - `body`: the body and the wheels' hubs.
   * - `dark`: the floor, the bumpers, the tyres and the driver's controls.
   * - `glass`: the glazing.
   * - `poles`: the stanchions beside the doorways.
   * - `seats`, `driverSeat`: those of the passengers and the driver's.
   */
  export type Colored =
    | "body"
    | "dark"
    | "glass"
    | "seats"
    | "poles"
    | "driverSeat";

  /** The authored colors of a bus whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = TRANSIT_BUS_COLORS;

  /** The clear span in metres between the innermost seat edges. */
  export type Dimension = "aisleWidth";

  /**
   * The affordance ids. `+Z` points forward and the curb side is `-X`; each
   * doorway has the same five ids, which begin with its name, here `front` and
   * `rear`:
   *
   * - `wheel`: the steering wheel, a positive turn to the left, with
   *   `leftSteeringGrip` and `rightSteeringGrip` on its rim.
   * - `frontLeftWheel`, `frontRightWheel`: the front wheels' steering, which
   *   follows `wheel` so that both roll about one centre.
   * - `frontLeftSpin`, `frontRightSpin`, `rearLeftSpin`, `rearRightSpin`: each
   *   road wheel's roll about its axle. Left is `+X`.
   * - `accelerator`, `brake`: a pedal's turn about its heel, a positive one down,
   *   with `acceleratorPad` and `brakePad` on its face for the sole.
   * - `driverSeat`: the driver's seat, facing forward.
   * - `frontDoor`, `rearDoor`: each bay's leading leaf, a slider whose travel,
   *   one leaf's width, opens it along `+Z`.
   * - `frontDoorFollower`, `rearDoorFollower`: each bay's other leaf, which moves
   *   along `-Z` by the same travel as its leader.
   * - `frontDoorway`, `rearDoorway`: each bay's opening in the curb-side wall, an
   *   aperture two leaves wide and the door's height tall, framed at floor
   *   level with `+Y` up and `+X` along `+Z`.
   * - `frontThreshold`, `rearThreshold`: the floor strip just inside each
   *   doorway, `threshold` deep and two leaves long, an unrotated surface where a
   *   boarding passenger first steps.
   * - `frontGrabRail`, `rearGrabRail`: the stanchion beside each doorway in the
   *   vestibule, a vertical bar from floor to ceiling held in a power grip
   *   round its diameter; any turn about it is the same grasp.
   * - `aisle`: the centre aisle's floor along the bus, an unrotated surface the
   *   `aisleWidth` across, level with the thresholds, where passengers stand
   *   and walk.
   * - `seat`: a forward-facing passenger seat on the street side (`+X`) next to
   *   the aisle, with a backrest.
   * - With `standingFittings`: `overheadRail`, a rail over the aisle's street
   *   side gripped from below, `strapGrip1` and on from the rear, each strap's
   *   grip bar, `strapPendulum1` and on, each strap's swing about the rail, and
   *   the `stopButton`, pressed toward the curb.
   * - With `fareReader`: `fareReader`, the reader's top face to tap a card on.
   */
  export type Affordance =
    | StandingRailAffordance
    | "wheel"
    | "accelerator"
    | "acceleratorPad"
    | "brake"
    | "brakePad"
    | "leftSteeringGrip"
    | "rightSteeringGrip"
    | "frontLeftWheel"
    | "frontRightWheel"
    | "frontLeftSpin"
    | "frontRightSpin"
    | "rearLeftSpin"
    | "rearRightSpin"
    | "driverSeat"
    | "fareReader"
    | `${DoorwayId}${"Door" | "DoorFollower" | "Doorway" | "Threshold" | "GrabRail"}`
    | "aisle"
    | "seat";

  /** Parameters of a transit bus's part: its aisle width, fittings, cab, build, colors and drawings. */
  export interface IPartParams {
    readonly aisleWidth?: IAutoMovieModelDeclaration.IBind<number, string>;
    readonly standingFittings?: IStandingFittings;
    readonly fareReader?: boolean;
    readonly cab?: Readonly<Partial<ICab>>;
    /** Each passenger row station locates the forward edge of the cushion and its seat contact. */
    readonly build?: Readonly<Partial<IBuild>>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * Declare a low-floor transit bus as a part standing at `Y = 0` under its centre, facing `+Z`.
   *
   * Its curbside doorways slide both leaves together, its front wheels follow the steering wheel
   * `wheel`, all four road wheels roll endlessly, and optional standing fittings and fare reader
   * expose their published sites and controls. Each doorway publishes the meeting edges as
   * `<id>DoorMark` and `<id>DoorFollowerMark`. They coincide at rest and separate along Z.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareTransitBusPart(params);
  }
}
