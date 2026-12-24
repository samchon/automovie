import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { TRANSIT_BUS_FLOOR } from "../../../internal/road-vehicle-geometry/TRANSIT_BUS_FLOOR";
import { createTransitBusArchetype } from "../../../internal/road-vehicle-geometry/createTransitBusArchetype";
import type { IStandingFittings } from "../../../internal/vehicle-structures/IStandingFittings";
import type { StandingRailAffordance } from "../../../internal/vehicle-structures/StandingRailAffordance";

/** Constructs a low-floor city bus with passenger contacts, doors and steering. */
export namespace AutoMovieArchetypeTransitBus {
  /** Height of the shared aisle and doorway thresholds above the road in metres, independent of aisle width. */
  export const FLOOR: number = TRANSIT_BUS_FLOOR;

  /**
   * Builds a rigid, two-door low-floor city bus for boarding, standing and
   * seated passenger scenes. The origin is at road height under the center of
   * the body. +Z points forward and −X faces the curb in right-hand traffic.
   * Open either door by advancing its leader to half the doorway width, in
   * metres. The threshold and aisle are level with one another. Board the front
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
   * @param params Source location, optional scene id and optional aisle width.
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
    return createTransitBusArchetype(params, seed);
  }

  /* Authorable passenger contacts and door controls in the bus frame. */
  /** Source location, optional scene identifier and optional aisle width. */
  export interface IParams {
    /** Where the production declares this model. */
    location: IAutoMovieCompilerLocation;

    /** Unique in the scene; defaults to `transitBus`. */
    id?: string;

    /**
     * Clear aisle width between the opposing seat cushions, metres. Required
     * without a seed.
     */
    aisleWidth?: number;

    /**
     * Adds an overhead rail with this many hanging straps, and a stop button on
     * the rear doorway's stanchion. Absent: the doorway stanchions alone.
     */
    standingFittings?: IStandingFittings;

    /** Adds a fare reader ahead of the front doorway. Absent: none. */
    fareReader?: boolean;

    /** The driver's place and the steering; a group left out is authored. */
    cab?: Readonly<Partial<ICab>>;
  }

  /**
   * The driver's place on the street side, ahead of the front axle, metres and
   * degrees. It has no pedals yet.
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
     * diameter and its rim's thickness.
     */
    wheel: {
      ahead: number;
      height: number;
      foot: number;
      diameter: number;
      rim: number;
    };

    /**
     * The driver's seat: how far its middle lies behind the steering wheel's
     * centre, the cushion's height over the raised floor, its width and depth,
     * and its back's height.
     */
    seat: {
      behind: number;
      height: number;
      width: number;
      depth: number;
      back: number;
    };
  }

  /** The clear span in metres between the innermost seat edges. */
  export type Dimension = "aisleWidth";

  /**
   * The affordance ids. `+Z` points forward and the curb side is `-X`; each
   * door bay has the same five ids, prefixed `front` or `rear`:
   *
   * - `wheel`: the steering wheel, a positive turn to the left, with
   *   `leftSteeringGrip` and `rightSteeringGrip` on its rim.
   * - `frontLeftWheel`, `frontRightWheel`: the front wheels' steering, which
   *   follows `wheel` so that both roll about one centre.
   * - `frontLeftSpin`, `frontRightSpin`, `rearLeftSpin`, `rearRightSpin`: each
   *   road wheel's roll about its axle. Left is `+X`.
   * - `driverSeat`: the driver's seat, facing forward.
   * - `frontDoor`, `rearDoor`: each bay's leading leaf, a slider whose travel,
   *   one leaf's width, opens it along `+Z`.
   * - `frontDoorFollower`, `rearDoorFollower`: each bay's other leaf, which moves
   *   along `-Z` by the same travel as its leader.
   * - `frontDoorway`, `rearDoorway`: each bay's opening in the curb-side wall, an
   *   aperture two leaves wide and the door's height tall, framed at floor
   *   level with `+Y` up and `+X` along `+Z`.
   * - `frontThreshold`, `rearThreshold`: the floor strip just inside each
   *   doorway, 0.39 m deep and two leaves long, an unrotated surface where a
   *   boarding passenger first steps.
   * - `frontGrabRail`, `rearGrabRail`: the stanchion beside each doorway in the
   *   vestibule, a vertical bar from floor to ceiling held in a power grip
   *   round its 1.375 in; any turn about it is the same grasp.
   * - `aisle`: the centre aisle's floor along the bus, an unrotated surface the
   *   `aisleWidth` across, level with the thresholds, where passengers stand
   *   and walk.
   * - `seat`: a forward-facing passenger seat on the street side (`+X`) next to
   *   the aisle, with a backrest.
   * - With `standingFittings`: `overheadRail`, a rail over the aisle's street
   *   side gripped from below, `strapHandle1` and on from the rear, each strap's
   *   grip bar, `strapPendulum1` and on, each strap's swing about the rail, and
   *   the `stopButton`, pressed toward the curb.
   * - With `fareReader`: `fareReader`, the reader's top face to tap a card on.
   */
  export type Affordance =
    | StandingRailAffordance
    | "wheel"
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
    | "frontDoor"
    | "frontDoorFollower"
    | "frontDoorway"
    | "frontThreshold"
    | "frontGrabRail"
    | "rearDoor"
    | "rearDoorFollower"
    | "rearDoorway"
    | "rearThreshold"
    | "rearGrabRail"
    | "aisle"
    | "seat";
}
