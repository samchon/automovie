import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { RAIL_CARRIAGE_REFERENCE } from "../../../internal/road-vehicle-geometry/RAIL_CARRIAGE_REFERENCE";
import type { RailCarriageDoorId } from "../../../internal/road-vehicle-geometry/RailCarriageDoorId";
import { createPlatformRailCarriageArchetype } from "../../../internal/road-vehicle-geometry/createPlatformRailCarriageArchetype";
import { createRailCarriageArchetype } from "../../../internal/road-vehicle-geometry/createRailCarriageArchetype";
import type { IStandingFittings } from "../../../internal/vehicle-structures/IStandingFittings";
import type { StandingRailAffordance } from "../../../internal/vehicle-structures/StandingRailAffordance";

/** Constructs the rail carriage archetype from its recipe. */
export namespace AutoMovieArchetypeRailCarriage {
  /**
   * The affordance ids. The car's origin is centred at rail-top height, `Z`
   * runs along the track and the platform side is `+X`:
   *
   * - `threshold`: the floor strip just inside the principal doorway at `Z = 0`,
   *   an unrotated surface with `+Y` up, where a boarding passenger first
   *   steps.
   * - `doorway`: the principal bay's opening in the `+X` side, an aperture two
   *   door leaves wide and the door's height tall, passed through to board.
   * - `aisle`: the cabin floor along the car's middle, an unrotated surface with
   *   `+Y` up, where passengers stand and walk.
   * - `seat`: the aisle-side seat on the `-X` side, facing `+Z`, its pad at the
   *   `seatHeight` above the floor, with a backrest.
   * - `grabRail`: the vertical pole just inside the principal bay, a bar from the
   *   floor to the ceiling held in a power grip round its 1.375 in; any turn
   *   about it is the same grasp.
   * - `door`, `rearDoor`, `frontDoor`: the leading leaves of the platform side's
   *   three door pairs at `Z = 0`, `-Z` and `+Z`, each a slider whose travel,
   *   one leaf's width, opens it along `+Z`.
   * - `farDoor0`, `farDoor1`, `farDoor2`: the leading leaves of the far side's
   *   three pairs from `-Z` to `+Z`, framed the same way.
   * - `doorFollower` and the like: each pair's following leaf, which moves along
   *   `-Z` by the same travel as its leader.
   * - With `standingFittings`: `overheadRail`, a rail along the car gripped
   *   from below, `strapHandle1` and on from `-Z`, each strap's grip bar,
   *   `strapPendulum1` and on, each strap's swing about the rail, and the
   *   `stopButton`, pressed toward the platform.
   */
  export type Affordance =
    | StandingRailAffordance
    | "threshold"
    | "doorway"
    | "aisle"
    | "seat"
    | "grabRail"
    | RailCarriageDoorId;

  /** The height of the seat pad's top above the finished cabin floor, in metres. */
  export type Dimension = "seatHeight";

  /** Source location, optional scene id and optional seat height in metres. */
  export interface IParams {
    /** Where the production declares this model. */
    location: IAutoMovieCompilerLocation;

    /** Scene model id, defaulting to railCarriage. */
    id?: string;

    /**
     * Seat pad top above the cabin floor, 17–19 inches expressed in metres.
     * A seed draws an omitted height in the band; without a seed it is required.
     */
    seatHeight?: number;

    /**
     * Adds an overhead rail with this many hanging straps, and a stop button on
     * the pole inside the principal doorway. Absent: the poles alone.
     */
    standingFittings?: IStandingFittings;
  }

  /** Parameters for the stationary boarding platform. */
  export interface IPlatformParams {
    /** Where the production declares this model. */
    location: IAutoMovieCompilerLocation;

    /** Unique scene id; defaults to `railPlatform`. */
    id?: string;
  }

  /**
   * A rapid-transit middle car based on the Southern California Rapid Transit
   * District's 1968 preliminary design, §§I.B and II.C.3–5 and II.C.10
   * (https://libraryarchives.metro.net/DPGTL/scrtd/1968-metro-rail-preliminary-design-criteria-and-outline-specifications.pdf).
   * The origin is centered across and along the car at rail-top height. Y is
   * up, Z runs along the track and +X faces the platform.
   *
   * Set the door slider to its maximum travel to open the principal bay at Z =
   * 0. The other five pairs have separate controls. Threshold and aisle are
   * upward surfaces. Board along −X onto threshold, then stage onward travel on
   * the aisle. The seat is the aisle-side seat on −X, facing +Z. The grabRail
   * is vertical, just inside the principal bay. Create the stationary platform
   * with `AutoMovieArchetypeRailCarriage.createPlatform` and move only the
   * carriage on a ride.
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
    return createRailCarriageArchetype(params, seed);
  }

  /** Outside width and floor height above rail in metres, reference §II.C.3. */
  export const REFERENCE: Readonly<IReference> = RAIL_CARRIAGE_REFERENCE;

  /**
   * A one-car segment of a level-boarding station platform, aligned with
   * `AutoMovieArchetypeRailCarriage.create` at the parked carriage's origin and
   * orientation. The platform is on +X and its track-facing edge runs along Z.
   * Keep this model stationary when giving the carriage its own ride.
   *
   * The 11-foot clear depth and one-foot contrasting edge strip are from the
   * Southern California Rapid Transit District's 1968 preliminary design §III.C
   * (https://libraryarchives.metro.net/DPGTL/scrtd/1968-metro-rail-preliminary-design-criteria-and-outline-specifications.pdf).
   * The 75 mm gap is inside the three-inch level-boarding bound in §1192.53(d)
   * (https://www.access-board.gov/ada/vehicles/subpart-c/).
   *
   * @param params Source location and optional scene id.
   * @returns The stationary platform model declaration, including the support
   *   top and its track edge.
   */
  export function createPlatform(
    params: IPlatformParams,
  ): IAutoMovieModelDeclaration<"platform" | "platformEdge", never> {
    return createPlatformRailCarriageArchetype(params);
  }

  /** The carriage's reference width and floor height, the shape of `REFERENCE`. */
  export interface IReference {
    /** The carriage's outside width, metres. */
    width: number;

    /** The floor's height above the rail, metres. */
    floor: number;
  }
}
