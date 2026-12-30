import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareRailCarriagePart } from "../../../internal/part-templates/rail/declareRailCarriagePart";
import { RAIL_CARRIAGE_BUILD } from "../../../internal/road-vehicle-geometry/RAIL_CARRIAGE_BUILD";
import { RAIL_CARRIAGE_COLORS } from "../../../internal/road-vehicle-geometry/RAIL_CARRIAGE_COLORS";
import { RAIL_CARRIAGE_REFERENCE } from "../../../internal/road-vehicle-geometry/RAIL_CARRIAGE_REFERENCE";
import { createRailCarriageArchetype } from "../../../internal/road-vehicle-geometry/createRailCarriageArchetype";
import { RAIL_CARRIAGE_DRESS } from "../../../internal/vehicle-detail/RAIL_CARRIAGE_DRESS";
import type { IStandingFittings } from "../../../internal/vehicle-structures/IStandingFittings";
import type { StandingRailAffordance } from "../../../internal/vehicle-structures/StandingRailAffordance";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeRailPlatform } from "./AutoMovieArchetypeRailPlatform";

/**
 * Declares a car of a train or a tram: a rapid-transit middle car where its
 * author states no other build.
 */
export namespace AutoMovieArchetypeRailCarriage {
  /**
   * The affordance ids. The car's origin is centred at rail-top height, `Z`
   * runs along the track and the platform side is `+X`:
   *
   * - `threshold`: the floor strip just inside the principal doorway, with `+Y`
   *   up. {@link part} uses the named platform doorway, while {@link create}
   *   uses the middle one. Both stand at `Z = 0` in the default car.
   * - `doorway`: the principal bay's opening in the `+X` side, an aperture two
   *   door leaves wide and the door's height tall.
   * - `aisle`: the cabin floor along the car's middle, an unrotated surface with
   *   `+Y` up.
   * - `seat`: the aisle-side seat on the `-X` side, facing `+Z`, its pad at the
   *   `seatHeight` above the floor, with a backrest. It is the rearmost seat of
   *   the last entry in `rows` that has seats on that side.
   * - `grabRail`: the vertical pole just inside the principal bay, a bar from the
   *   floor to the ceiling held in a power grip; any turn about it is the same
   *   grasp.
   * - `door`, `rearDoor`, `frontDoor`: the leading leaves of the platform side's
   *   three door pairs at `Z = 0`, `-Z` and `+Z`, each a slider whose travel,
   *   one leaf's width, opens it along `+Z`.
   * - `door1` and on: the leading leaves of further doorways on the platform side.
   * - `farDoor0`, `farDoor1`, `farDoor2`: the leading leaves of the far side's
   *   three pairs from `-Z` to `+Z`, framed the same way.
   * - `doorFollower` and the like: each pair's following leaf, which moves along
   *   `-Z` by the same travel as its leader.
   * - `frontTruck`, `rearTruck`: the turn of the truck toward `+Z` and `-Z` about
   *   the vertical under the floor.
   * - `truck1` and on: the turn of further trucks.
   * - `frontTruckFrontAxle` and the like: the roll of each truck's wheelsets. The
   *   foremost is `FrontAxle`, the rearmost `RearAxle`, and those between them
   *   are `MiddleAxle1` and on from the rear.
   * - With `standingFittings`: `overheadRail`, a rail along the car gripped
   *   from below, `strapGrip1` and on from `-Z`, each strap's grip bar,
   *   `strapPendulum1` and on, each strap's swing about the rail, and the
   *   `stopButton`, pressed toward the platform.
   *
   * A car lacks the ids of what its build leaves out: `threshold`, `doorway`,
   * `grabRail` and `stopButton` without a doorway on the platform side, `seat`
   * without a row on the far side.
   */
  export type Affordance =
    | StandingRailAffordance
    | "threshold"
    | "doorway"
    | "aisle"
    | "seat"
    | "grabRail"
    | TruckId
    | `${TruckId}${"FrontAxle" | "RearAxle" | `MiddleAxle${number}`}`
    | DoorwayId
    | `${DoorwayId}Follower`;

  /** The names of doorways, those on the far side with `far`. */
  export type DoorwayId =
    | "door"
    | "rearDoor"
    | "frontDoor"
    | `door${number}`
    | `farDoor${number}`;

  /** The names of trucks. */
  export type TruckId = "frontTruck" | "rearTruck" | `truck${number}`;

  /** The height of the seat pad's top above the finished cabin floor, in metres. */
  export type Dimension = "seatHeight";

  /**
   * What the car is built to, metres unless stated. `build` replaces any of
   * these figures. A station is a place along the car from its middle, positive
   * toward `+Z`.
   */
  export interface IBuild {
    /** Length over the couplers. */
    length: number;

    /** Width over all. */
    width: number;

    /** The roof's top above the rail. */
    height: number;

    /** The finished floor above the rail. */
    floor: number;

    /** The ceiling above the floor. */
    ceiling: number;

    /** Thickness of the floor. */
    floorThickness: number;

    /** Thickness of a side wall. */
    wall: number;

    /** Thickness of the walls beside the gangway at each end. */
    endWall: number;

    /** Width of the metal strip along each edge of the floor. */
    threshold: number;

    /**
     * The doorways of each side, any number of them; the walls and windows fill
     * what they leave. A door that meets its neighbour is reported.
     */
    doorways: {
      platform: readonly IDoorway[];
      far: readonly IDoorway[];
    };

    /** What every sliding door is made to. */
    door: IDoor;

    /** The windows between the doorways. */
    window: IWindow;

    /** The double seats. */
    seat: ISeat;

    /** Where the rows of double seats stand. */
    rows: readonly ISeatRows[];

    /** The poles inside the doorways. */
    pole: IPole;

    /** The rail over the aisle, which `standingFittings` adds. */
    overhead: IOverhead;

    /**
     * Where the trucks stand, any number of them: three of two axles or two of
     * three make a car of six. A truck that meets its neighbour is reported.
     */
    trucks: readonly ITruckPlace[];

    /** What every truck is made to. */
    truck: ITruck;

    /** The coupler at each end. */
    coupler: ICoupler;

    /** Mass of the empty car, kilograms. */
    mass: number;

    /** Density of the glazing with its frame against the body's, which is 1. */
    glassDensity: number;
  }

  /** A doorway in one side. */
  export interface IDoorway {
    /** Its name, unique in the car, which its leading leaf bears. */
    id: DoorwayId;

    /** Station of its middle. */
    station: number;
  }

  /** The two leaves of a doorway, which slide between skin and liner. */
  export interface IDoor {
    /** One leaf's width, half a doorway, which is also how far it slides. */
    leaf: number;

    /** The doorway's height. */
    height: number;

    /** Height of a leaf below its glass. */
    lower: number;

    /** Height of a leaf above its glass. */
    cap: number;

    /** Thickness of a leaf. */
    thickness: number;

    /** From the car's side to a leaf's outer face. */
    inset: number;

    /** Thickness of the liner inside a leaf's pocket. */
    liner: number;

    /** From the car's side to the liner's outer face. */
    linerInset: number;
  }

  /** A row of windows in a stretch of wall. */
  export interface IWindow {
    /** The glass's lower edge above the floor. */
    sill: number;

    /** Height of the wall between the glass and the doorway's top. */
    lintel: number;

    /** The widest step from one window to the next. */
    pitch: number;

    /** Width of the post between two windows. */
    post: number;
  }

  /** Rows of double seats that stand one behind the other, facing `+Z`. */
  export interface ISeatRows {
    /** Rear edge of the rearmost pad in metres, as a station or a relation of lengths. */
    station: IAutoMovieModelDeclaration.IExpression<never>;

    /**
     * How many rows.
     *
     * @type uint32
     */
    count: number;

    /** The side of the aisle. Absent: both. */
    side?: "platform" | "far";
  }

  /** A double seat. */
  export interface ISeat {
    /** Width of one place. */
    width: number;

    /** Depth of the pad. */
    depth: number;

    /** Height of the backrest above the pad. */
    back: number;

    /** Thickness of the backrest. */
    backThickness: number;

    /** Thickness of the pad. */
    pad: number;

    /** From one row to the next. */
    pitch: number;
  }

  /** A vertical pole by a doorway. */
  export interface IPole {
    /** Diameter. */
    diameter: number;

    /** From the car's side to the pole's middle. */
    inboard: number;

    /** From the doorway's edge to the pole's middle. */
    beyondDoor: number;
  }

  /** A rail along the edge of the aisle. */
  export interface IOverhead {
    /** Its length, centred on the car. */
    length: number;

    /** Its middle above the floor. */
    height: number;
  }

  /** A truck's place under the car. */
  export interface ITruckPlace {
    /** Its name, unique in the car, with which its axles' names begin. */
    id: TruckId;

    /** Station of its middle. */
    station: number;

    /**
     * Where its axles lie from its middle, positive toward `+Z`, any number of
     * them. Absent: two, `truck.wheelbase` apart.
     */
    axles?: readonly number[];
  }

  /** A truck, which turns under the floor on its wheelsets. */
  export interface ITruck {
    /** Between the two axles of a truck that states no `axles`. */
    wheelbase: number;

    /** Between the wheels' middles. */
    gauge: number;

    /** The frame's underside above the rail. */
    foot: number;

    /** Height of the frame. */
    height: number;

    /** Width of the frame, less than the room between the wheels. */
    width: number;

    /** Length of the frame. */
    length: number;

    /** Length of the bolster between the frame and the floor. */
    bolster: number;

    /** Radius of a wheel. */
    wheel: number;

    /** Width of a wheel's tread. */
    tread: number;

    /** Radius of an axle. */
    axle: number;

    /** Degrees a truck turns to either side. */
    swing: number;
  }

  /** The coupler at one end of the car, hung under the floor. */
  export interface ICoupler {
    /** How far it stands out from the end wall. */
    length: number;

    /** How far it reaches back under the floor. */
    shank: number;

    /** Its width. */
    width: number;

    /** Its height. */
    height: number;
  }

  /** Source location, optional scene id and optional seat height in metres. */
  export interface IParams extends AutoMovieArchetypeDetail.IOptions {
    /** Where the production declares this model. */
    location?: IAutoMovieCompilerLocation;

    /** Scene model id, defaulting to railCarriage. */
    id?: string;

    /**
     * Seat pad top above the cabin floor, metres: 17 to 19 inches unless `sizes`
     * says otherwise. A seed draws an omitted height in that band; without a
     * seed it is required.
     */
    seatHeight?: number;

    /**
     * `published` keeps the seat to the height of a transfer seat; `specimen`
     * takes the author's own, which is then required.
     */
    sizes?: "published" | "specimen";

    /** Replaces figures of `BUILD`. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /**
     * Adds an overhead rail with this many hanging straps, and a stop button on
     * the pole inside the principal doorway. Absent: the poles alone.
     */
    standingFittings?: IStandingFittings;
  }

  /** Parameters of the platform beside the car. */
  export type IPlatformParams = AutoMovieArchetypeRailPlatform.IParams;

  /**
   * A rapid-transit middle car based on the Southern California Rapid Transit
   * District's 1968 preliminary design, §§I.B and II.C.3–5 and II.C.10
   * (https://libraryarchives.metro.net/DPGTL/scrtd/1968-metro-rail-preliminary-design-criteria-and-outline-specifications.pdf).
   * The origin is centered across and along the car at rail-top height. Y is
   * up, Z runs along the track and +X faces the platform.
   *
   * The door slider at its maximum travel opens the principal bay at Z = 0. Every
   * other pair has a control of its own. The seat is the aisle-side seat on
   * −X, facing +Z. The grabRail is vertical, just inside the principal bay. The
   * trucks turn and their wheels roll. `AutoMovieArchetypeRailPlatform` is the
   * platform beside it.
   *
   * @param params Source location, model id and floor-relative seat height. An
   *   authored `seatHeight` wins over the seed.
   * @param seed Numeric seed that draws an omitted seat height inside the band.
   *   Without it an omitted seat height is reported.
   * @returns The rail carriage model declaration.
   */
  export function create(
    params: AutoMovieArchetypeRailCarriage.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeRailCarriage.Affordance,
    AutoMovieArchetypeRailCarriage.Dimension
  > {
    return dressModel(
      createRailCarriageArchetype(params, seed),
      params.detail,
      RAIL_CARRIAGE_DRESS,
    );
  }

  /** What the car is built to where `build` says nothing. */
  export const BUILD: Readonly<IBuild> = RAIL_CARRIAGE_BUILD;

  /**
   * The parts that have a color of their own:
   *
   * - `body`: the body, the doors and the poles.
   * - `under`: the floor, the seat bases and all that is under the car.
   * - `glass`, `seats`: each its own.
   */
  export type Colored =
    | "body"
    | "under"
    | "glass"
    | "seats";

  /** The authored colors of a car whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = RAIL_CARRIAGE_COLORS;

  /** Outside width and floor height above rail in metres, reference §II.C.3. */
  export const REFERENCE: Readonly<IReference> = RAIL_CARRIAGE_REFERENCE;

  /**
   * A one-car segment of a level-boarding station platform, aligned with
   * `AutoMovieArchetypeRailCarriage.create` at the parked carriage's origin and
   * orientation. The platform is on +X and its track-facing edge runs along Z.
   * The same model as `AutoMovieArchetypeRailPlatform.create`.
   *
   * The 11-foot clear depth and one-foot contrasting edge strip are from the
   * Southern California Rapid Transit District's 1968 preliminary design §III.C
   * (https://libraryarchives.metro.net/DPGTL/scrtd/1968-metro-rail-preliminary-design-criteria-and-outline-specifications.pdf).
   * The 75 mm gap is inside the three-inch level-boarding bound in §1192.53(d)
   * (https://www.access-board.gov/ada/vehicles/subpart-c/).
   *
   * @param params Source location, optional scene id and sizes.
   * @returns The stationary platform model declaration, including the support
   *   top and its track edge.
   */
  export function createPlatform(
    params: IPlatformParams,
  ): IAutoMovieModelDeclaration<"platform" | "platformEdge", never> {
    return AutoMovieArchetypeRailPlatform.create(params);
  }

  /** The carriage's reference width and floor height, the shape of `REFERENCE`. */
  export interface IReference {
    /** The carriage's outside width, metres. */
    width: number;

    /** The floor's height above the rail, metres. */
    floor: number;
  }

  /** What differs from {@link BUILD}, and the seat's height. */
  export interface IPartParams {
    /** Platform doorway carrying the threshold, grab rail and button. Defaults to `door`. */
    readonly principal?: DoorwayId;

    /**
     * Seat pad top above the cabin floor, metres. Absent, 18 inches, the middle of the band of a
     * transfer seat.
     */
    readonly seatHeight?: IAutoMovieModelDeclaration.IBind<number, string>;

    /** Replaces figures of {@link BUILD}. */
    readonly build?: Partial<IBuild>;

    /**
     * Adds an overhead rail with this many hanging straps, and a stop button on the pole inside
     * the principal doorway. Absent: the poles alone.
     */
    readonly standingFittings?: IStandingFittings;

    /**
     * High-detail forms in the frames of the solids, by `<member>-<solid>`.
     * For a wall gap, use `body-`, the side (`platform` or `far`), the piece
     * (`Sill`, `Lintel`, `Post` or `Pane`) and the gap number. Count open
     * stretches of wall from zero in increasing Z after removing the doorways.
     * For example, `body-platformPane1` draws every pane in the second gap.
     */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /** Figures of the platform beside the car. */
  export type IPlatformPartParams = AutoMovieArchetypeRailPlatform.IPartParams;

  /**
   * The same car as a part, whose port `base` is its origin at rail-top height.
   *
   * Its principal sites follow the named platform doorway and are absent when it is missing.
   * It has the places and controls of {@link Affordance}. `stopButtonFace` is where a finger
   * presses, `doorMark` and the like mark the edge at which the leaves of a doorway meet, and
   * `frontTruckFrontAxleMark` and the like the foremost point of a left tread. Each wheelset has
   * the bands `frontTruckFrontAxleLeftRoad` and `frontTruckFrontAxleRightRoad`.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareRailCarriagePart(params);
  }

  /** The platform beside the car, the same part as `AutoMovieArchetypeRailPlatform.part`. */
  export function partPlatform(params: IPlatformPartParams = {}): IAutoMoviePartAssembly {
    return AutoMovieArchetypeRailPlatform.part(params);
  }
}
