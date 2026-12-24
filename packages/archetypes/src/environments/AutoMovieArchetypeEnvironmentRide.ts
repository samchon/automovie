import type {
  IAutoMovieCompilerLocation,
  IAutoMovieEnvironmentModelSource,
  IAutoMovieModelDeclaration,
  IAutoMovieTrackedRide,
} from "@automovie/interface";

import { declareEnvironmentRide } from "../internal/environment-declaration/declareEnvironmentRide";
import { coasterCarEnvironmentRideArchetype } from "../internal/ride-vehicles/coasterCarEnvironmentRideArchetype";

/** An amusement ride on a banked track: its car, rails and waiting platforms. */
export namespace AutoMovieArchetypeEnvironmentRide {
  /** The car is a declaration or a shared reference in the same module. */
  export interface ITrack extends Omit<IAutoMovieTrackedRide, "car"> {
    readonly car: IAutoMovieEnvironmentModelSource;
  }

  /**
   * The car's contacts and joints: its seat, facing +Z, its level threshold on +X,
   * and of a car with a lap bar the bar's grip `restraintBar` and its hinge
   * `restraint`, which turns from the rider's lap to over the car's front.
   */
  export type CarAffordance = "seat" | "boarding" | "restraint" | "restraintBar";

  /**
   * The car's sizes, metres: `width` and `length` over all; `floorHeight`, the
   * floor's top over the track; `seatWidth`, `seatDepth` and `seatHeight` over the
   * floor; `backHeight` over the seat; `seatAside`, how far the seat stands from
   * the car's middle toward -X, which leaves the way in free; `panelHeight`, the
   * front's and the far side's over the floor; `boardingDepth` along the car;
   * `wheelDiameter` and `wheelWidth`, whose wheels roll on the rails under the
   * floor's edges; and `lapHeight`, a lap bar's middle over the seat.
   */
  export type CarDimension =
    | "width"
    | "length"
    | "floorHeight"
    | "seatWidth"
    | "seatDepth"
    | "seatHeight"
    | "backHeight"
    | "seatAside"
    | "panelHeight"
    | "boardingDepth"
    | "wheelDiameter"
    | "wheelWidth"
    | "lapHeight";

  /** What an author states of a coaster car; a size left out is authored. */
  export interface ICar extends Partial<Record<CarDimension, number>> {
    /**
     * Mass of the empty car, kilograms. Without it the car is drawn alone and
     * takes no part in a contact.
     *
     * @exclusiveMinimum 0
     */
    mass?: number;

    /** Gives the car a lap bar, which rests closed. */
    restraint?: boolean;
  }

  /**
   * Make a single-seat amusement ride car with a level side threshold.
   *
   * The origin is at track height, on which its four wheels stand. The car faces
   * +Z, its threshold is on +X and its seat faces +Z. A production can substitute
   * another admitted carriage while leaving the path unchanged.
   *
   * @param id Model identity, defaulting to coaster-car.
   * @param car The car's sizes, mass and restraint.
   * @returns A model declaration with seat and boarding sites.
   */
  export function coasterCar(
    location: IAutoMovieCompilerLocation,
    id?: string,
    car: ICar = {},
  ): IAutoMovieModelDeclaration<CarAffordance, CarDimension> {
    return coasterCarEnvironmentRideArchetype(location, id, car);
  }

  /**
   * Declare a track, its car and its waiting platforms for the environment
   * compiler.
   *
   * The car stands at its rest distance as `carrier`, and its contacts are the
   * anchors `carrier/<affordance id>`. Each stop's anchor, `stops/<stop>`, is the
   * boarding threshold of a car held at the stop. The compiled environment's
   * `tracks` gives the path and the distances on it to the motion that carries
   * the car.
   *
   * @param input Path, rigid car with a named threshold and rider contact, rest
   *   distance and named stops.
   * @returns The ride declaration. The environment compiler reports invalid
   *   geometry.
   */
  export function trackedRide(
    input: ITrack,
  ): ReturnType<typeof declareEnvironmentRide> {
    return declareEnvironmentRide(input);
  }
}
