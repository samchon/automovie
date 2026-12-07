import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { vehicleRidingKitesurf } from "../internal/vehicle-riding/vehicleRidingKitesurf";
import { vehicleRidingRideElephant } from "../internal/vehicle-riding/vehicleRidingRideElephant";
import { vehicleRidingRideMechanicalBull } from "../internal/vehicle-riding/vehicleRidingRideMechanicalBull";
import { vehicleRidingRideMotorcycle } from "../internal/vehicle-riding/vehicleRidingRideMotorcycle";
import { vehicleRidingRideScooter } from "../internal/vehicle-riding/vehicleRidingRideScooter";
import { vehicleRidingRollerSkate } from "../internal/vehicle-riding/vehicleRidingRollerSkate";
import { vehicleRidingUnicycle } from "../internal/vehicle-riding/vehicleRidingUnicycle";
import { vehicleRidingWaterSki } from "../internal/vehicle-riding/vehicleRidingWaterSki";
import { vehicleRidingWindsurf } from "../internal/vehicle-riding/vehicleRidingWindsurf";

/** Riding and gliding actions on authored carrier and runner motion. */
export namespace AutoMovieMotionHumanVehicleRiding {
  /** Timed travel on two worn skate runners. */
  export interface IRollerSkate extends Omit<
    IAutoMovieMotionHumanBase.IGlideTravel,
    "start" | "end" | "strokes"
  > {
    /** Positive seconds for the left push and return. */
    leftPush: number;

    /** Positive seconds for the right push and return. */
    rightPush: number;

    /** Positive seconds to coast after the two pushes. */
    coast: number;

    /** Knee flexion in degrees, or the glide command's stance when absent. */
    crouch?: number;
  }

  /** The supported feet, live pull, and two hand contacts for a water glide. */
  export interface IWaterGlide {
    /** Positive seconds of glide after the hands reach the control. */
    duration: number;

    /** Positive seconds to reach the boom, bar or handle. */
    approach: number;

    /** The deck or ski sites that bear the two feet. */
    feet: IAutoMovieMotionHumanBase.IFeet;

    /** A distinct material grip site for each hand on the control. */
    grips: IAutoMovieMotionHumanBase.IFeet;

    /**
     * The sail, kite or boat load already borne by the equipment at entry.
     * The deck stance responds to it over the entire glide, including approach.
     */
    pull: IAutoMovieMotionHumanBase.IGlidePull;

    /** Knee flexion in degrees, or the glide command's stance when absent. */
    crouch?: number;
  }

  /** A seated entry on a moving carrier. */
  export interface ISeatRide extends Pick<
    IAutoMovieMotionHumanBase.IRide,
    "site" | "share" | "attitude"
  > {
    /** Positive seconds carried after any grip approach. */
    duration: number;
  }

  /** A seated unicyclist carried by a saddle and two moving pedal sites. */
  export interface IUnicycle extends ISeatRide {
    /** The pedal sites, following the authored crank on its wheel. */
    pedals: IAutoMovieMotionHumanBase.IFeet;
  }

  /** A one-handed ride on a mechanical bull. */
  export interface IMechanicalBull extends ISeatRide {
    /** Positive seconds to reach the handle. */
    approach: number;

    /** The bull's handle. */
    handle: IAutoMovieMotionFrameTargetSite;

    /** The hand on the handle. The other remains free. */
    hand: AutoMovieHumanSide;
  }

  /** A seated rider with feet on rests and both hands on the bars. */
  export interface IHandlebarRide extends Omit<
    ISeatRide,
    "share" | "attitude"
  > {
    /** Positive seconds to reach the bar grips. */
    approach: number;

    /** The two peg sites fixed to the motorcycle seat's prop, or live scooter rests. */
    feet: IAutoMovieMotionHumanBase.IFeet;

    /** The separate live left and right bar grips. */
    grips: IAutoMovieMotionHumanBase.IFeet;
  }

  /**
   * Push left, push right, then coast or brake on two worn roller skates.
   *
   * Enter standing on both runners. Supply their worn sites, a route in
   * world metres and a speed cap. The base follows the route and banks
   * into bends using the shared glide command.
   *
   * @throws {AutoMovieMotionHumanRefusal} For an unsupported entry, invalid
   *   route or speed cap, missing runner sites, or infeasible stance.
   * @mechanics delegated
   */
  export function rollerSkate(
    context: IAutoMovieMotionHumanActionContext<IRollerSkate>,
  ): IAutoMovieMotionHumanPrepared {
    return vehicleRidingRollerSkate(context);
  }

  /**
   * Carry a seated unicyclist on its saddle, with both balls of the feet on
   * the live pedals. The cycle and its balance come from the authored carrier.
   *
   * @throws {AutoMovieMotionHumanRefusal} For a nonseated entry, nonpositive
   *   duration or pedal out of reach.
   * @mechanics delegated
   */
  export function unicycle(
    context: IAutoMovieMotionHumanActionContext<IUnicycle>,
  ): IAutoMovieMotionHumanPrepared {
    return vehicleRidingUnicycle(context);
  }

  /**
   * Follow a sailboard's deck sites while taking the boom in both hands.
   * The deck stance responds to the sail's supplied pull.
   *
   * @throws {AutoMovieMotionHumanRefusal} For an unsupported stance, an
   *   occupied hand, nonpositive timing, invalid pull, or unreachable boom.
   * @mechanics delegated
   */
  export function windsurf(
    context: IAutoMovieMotionHumanActionContext<IWaterGlide>,
  ): IAutoMovieMotionHumanPrepared {
    return vehicleRidingWindsurf(context);
  }

  /**
   * Follow a kiteboard's deck sites while taking the kite bar in both hands.
   * The deck stance responds to the kite's supplied pull.
   *
   * @throws {AutoMovieMotionHumanRefusal} For an unsupported stance, an
   *   occupied hand, nonpositive timing, invalid pull, or unreachable bar.
   * @mechanics delegated
   */
  export function kitesurf(
    context: IAutoMovieMotionHumanActionContext<IWaterGlide>,
  ): IAutoMovieMotionHumanPrepared {
    return vehicleRidingKitesurf(context);
  }

  /**
   * Follow two ski sites while taking the tow handle in both hands. The
   * deck stance responds to the boat's supplied pull.
   *
   * @throws {AutoMovieMotionHumanRefusal} For an unsupported stance, an
   *   occupied hand, nonpositive timing, invalid pull, or unreachable handle.
   * @mechanics delegated
   */
  export function waterSki(
    context: IAutoMovieMotionHumanActionContext<IWaterGlide>,
  ): IAutoMovieMotionHumanPrepared {
    return vehicleRidingWaterSki(context);
  }

  /**
   * Ride a moving elephant astride, with the seat and both thighs carried at
   * the declared site. Enter in the supported pose that will ride the animal.
   *
   * @throws {AutoMovieMotionHumanRefusal} For a nonseated entry or nonpositive duration.
   * @mechanics delegated
   */
  export function rideElephant(
    context: IAutoMovieMotionHumanActionContext<ISeatRide>,
  ): IAutoMovieMotionHumanPrepared {
    return vehicleRidingRideElephant(context);
  }

  /**
   * Ride a mechanical bull astride with a single hand on the live handle.
   * The entry pose rides the translated and tilted saddle. The optional
   * attitude share controls how much the rider counter-tilts.
   *
   * @throws {AutoMovieMotionHumanRefusal} For a nonseated entry, occupied
   *   gripping hand, nonpositive timing, or unreachable handle.
   * @mechanics delegated
   */
  export function rideMechanicalBull(
    context: IAutoMovieMotionHumanActionContext<IMechanicalBull>,
  ): IAutoMovieMotionHumanPrepared {
    return vehicleRidingRideMechanicalBull(context);
  }

  /**
   * Carry the astride entry with soles already on the seat's rigid pegs.
   * Reach its moving bar grips. The carrier includes cornering lean, as in Jolt's
   * MotorcycleController (MIT, 7f019b736a52c6ab2585583d588308cd50615292).
   *
   * @throws {AutoMovieMotionHumanRefusal} For a nonseated entry, occupied
   *   hand, nonpositive timing, a peg outside the entered sole or its
   *   carrier, or an unreachable grip.
   * @mechanics delegated
   */
  export function rideMotorcycle(
    context: IAutoMovieMotionHumanActionContext<IHandlebarRide>,
  ): IAutoMovieMotionHumanPrepared {
    return vehicleRidingRideMotorcycle(context);
  }

  /**
   * Ride a seated scooter with both soles on its floorboard and the hands on
   * its moving bar grips. The rider follows the scooter's authored lean.
   *
   * @throws {AutoMovieMotionHumanRefusal} For a nonseated entry, occupied
   *   hand, nonpositive timing, or unreachable floorboard site or grip.
   * @mechanics delegated
   */
  export function rideScooter(
    context: IAutoMovieMotionHumanActionContext<IHandlebarRide>,
  ): IAutoMovieMotionHumanPrepared {
    return vehicleRidingRideScooter(context);
  }
}
