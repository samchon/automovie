import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeRowingMachineData } from "../internal/training-apparatus/AutoMovieArchetypeRowingMachineData";

import {
  createRowingMachineArchetype,
} from "../internal/training-apparatus/rowingMachineOperations";

/** Constructs the rowing machine archetype from its recipe. */
export namespace AutoMovieArchetypeRowingMachine {
  /**
   * A rowing machine (an ergometer): a monorail with a sliding seat, a flywheel
   * at the front, two foot stretchers and a handle on its chain.
   *
   * The rail runs along `Z` centred over the origin, its front (the flywheel's
   * end) toward `+Z`, so the rower sits facing `+Z`. `seat` is the seat at its
   * catch-most place near the feet, `+Z` the way the rower faces; `handle` the
   * bar the hands pull, along `X` in front of the stretchers at rest on its
   * hook; `leftFoot` and `rightFoot` the stretchers' plates, tilted back toward
   * the rower.
   *
   * @param params The legs and any dimension the author fixes.
   * @param seed The seed that draws the legs when they are not given and every
   *   dimension left free inside its band; absent, the standard legs and the
   *   middle of each band.
   * @returns The rowing machine.
   * @throws {AutoMovieArchetypeRefusal} For legs Concept2 does not list or a
   *   fixed dimension outside its band.
   */
  export function create(
    params: AutoMovieArchetypeRowingMachine.IParams | undefined = undefined,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeRowingMachine.Affordance,
    AutoMovieArchetypeRowingMachine.Dimension
  > {
    return createRowingMachineArchetype(params, seed);
  }

  /** The rail's section, metres: an estimate. */
  export const RAIL: number = 0.08;

  /** The seat's width, depth and thickness, metres: estimates. */
  export const SEAT: Readonly<ISeat> = {
    width: 0.3,
    depth: 0.25,
    thick: 0.05,
  };

  /**
   * The seat's front from the rail's front end at the catch, metres: an
   * estimate.
   */
  export const REACH: number = 0.9;

  /** Each stretcher plate's width and height, metres: estimates. */
  export const PLATE: Readonly<IPlate> = {
    width: 0.12,
    height: 0.28,
  };

  /**
   * The stretchers' tilt back from upright toward the rower, degrees: an
   * estimate.
   */
  export const TILT: number = 40;

  /** The handle's diameter, metres: an estimate. */
  export const GRIP: number = 0.032;

  /**
   * The affordance ids:
   *
   * - `seat`: the seat at the catch, `+Z` the way the rower faces.
   * - `handle`: the handle, a bar along `X` taken from the rower's side.
   * - `leftFoot`, `rightFoot`: the stretchers' plates, `+Y` out toward the soles.
   */
  export type Affordance = "seat" | "handle" | "leftFoot" | "rightFoot";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `seatHeight`: the seat's top above the floor.
   * - `length`: the rail's.
   * - `width`: the feet's.
   * - `handleWidth`: the handle's.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "seatHeight"
    | "length"
    | "width"
    | "handleWidth"
    | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    seatHeight: "m",
    length: "m",
    width: "m",
    handleWidth: "m",
    mass: "kg",
  };

  /** Concept2's legs. */
  export type Legs = "standard" | "tall";

  /**
   * Each legs' seat height and mass, metres and kilograms, the default first:
   * Concept2's "14 in (36 cm) from the floor on the standard legs and 20 in (51
   * cm) on the tall legs", "57 lb on the standard legs, 68 lb on the tall legs"
   * (at the address `CONCEPT2` gives).
   */
  export const LEGS: Readonly<
    Record<Legs, Readonly<Partial<Record<Dimension, number>>>>
  > = {
    standard: {
      seatHeight: 14 * AutoMovieArchetypeUnits.INCH,
      mass: 57 * AutoMovieArchetypeUnits.POUND,
    },
    tall: {
      seatHeight: 20 * AutoMovieArchetypeUnits.INCH,
      mass: 68 * AutoMovieArchetypeUnits.POUND,
    },
  };

  /**
   * The parameters: the legs, and any free dimension fixed to a value inside
   * its band.
   */
  export interface IParams extends Partial<
    Record<Exclude<Dimension, "seatHeight" | "mass">, number>
  > {
    /** Concept2's legs; drawn from the seed when absent. */
    legs?: Legs;

    /** The model's id, unique in a scene; `rowingMachine` when absent. */
    id?: string;
  }

  /** The band of each free dimension. */
  export const BANDS: Readonly<
    Record<Exclude<Dimension, "seatHeight" | "mass">, IAutoMovieArchetypeBand>
  > = {
    length: AutoMovieArchetypeBand.metres(
      96 * AutoMovieArchetypeUnits.INCH,
      96 * AutoMovieArchetypeUnits.INCH,
      `${AutoMovieArchetypeRowingMachineData.CONCEPT2}: 96 in long`,
    ),
    width: AutoMovieArchetypeBand.metres(
      24 * AutoMovieArchetypeUnits.INCH,
      24 * AutoMovieArchetypeUnits.INCH,
      `${AutoMovieArchetypeRowingMachineData.CONCEPT2}: 2 ft wide`,
    ),
    handleWidth: AutoMovieArchetypeBand.metres(
      0.45,
      0.55,
      "Concept2's page read gives no handle width",
      true,
    ),
  };

  /** The sliding seat's size, the shape of `SEAT`. */
  export interface ISeat {
    /** The seat's width, metres. */
    width: number;

    /** The seat's depth, metres. */
    depth: number;

    /** The seat's thickness, metres. */
    thick: number;
  }

  /** A foot stretcher plate's size, the shape of `PLATE`. */
  export interface IPlate {
    /** Each stretcher plate's width, metres. */
    width: number;

    /** Each stretcher plate's height, metres. */
    height: number;
  }
}
