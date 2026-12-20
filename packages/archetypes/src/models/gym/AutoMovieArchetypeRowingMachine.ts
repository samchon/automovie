import type { IAutoMovieModelDeclaration, IAutoMovieCompilerLocation } from "@automovie/interface";
import type { AutoMovieModelUnit, IAutoMovieModelBand } from "@automovie/interface";

import { ROWING_MACHINE_BANDS } from "../../internal/training-apparatus/ROWING_MACHINE_BANDS";
import { ROWING_MACHINE_LEGS } from "../../internal/training-apparatus/ROWING_MACHINE_LEGS";
import { ROWING_MACHINE_UNITS } from "../../internal/training-apparatus/ROWING_MACHINE_UNITS";
import { createRowingMachineArchetype } from "../../internal/training-apparatus/createRowingMachineArchetype";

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
   * the rower. The seat and the handle travel toward `-Z` through separate
   * sliders. Both grip sites move with the handle.
   *
   * @param params The legs and any dimension the author fixes.
   * @param seed The seed that draws the legs when they are not given and every
   *   dimension left free inside its band; absent, the standard legs and the
   *   middle of each band.
   * @returns The admitted model or the independent authored input findings.
   */
  export function create(
    params: AutoMovieArchetypeRowingMachine.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeRowingMachine.Affordance,
    AutoMovieArchetypeRowingMachine.Dimension
  > {
    return createRowingMachineArchetype(params, seed);
  }

  /**
   * The affordance ids:
   *
   * - `seat`: the seat at the catch, `+Z` the way the rower faces.
   * - `handle`: the handle, a bar along `X` taken from the rower's side.
   * - `leftGrip`, `rightGrip`: the handle's half on `+X` and on `-X`.
   * - `seatTravel`, `handleTravel`: the sliders the seat and the handle run on.
   * - `leftFoot`, `rightFoot`: the stretchers' plates, `+Y` out toward the soles.
   */
  export type Affordance =
    | "seat" | "seatTravel" | "handle" | "handleTravel"
    | "leftGrip" | "rightGrip" | "leftFoot" | "rightFoot";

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
    | "rail"
    | "seatWidth"
    | "seatDepth"
    | "seatThickness"
    | "reach"
    | "plateWidth"
    | "plateHeight"
    | "plateThickness"
    | "tilt"
    | "grip"
    | "footDepth"
    | "caseWidth"
    | "caseHeight"
    | "caseDepth"
    | "handleRise"
    | "handleInset"
    | "plateInset"
    | "plateGap"
    | "seatTravel"
    | "handleTravel"
    | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = ROWING_MACHINE_UNITS;

  /** Concept2's legs. */
  export type Legs = "standard" | "tall";

  /**
   * Each legs' seat height and mass, metres and kilograms, the default first:
   * Concept2's "14 in (36 cm) from the floor on the standard legs and 20 in (51
   * cm) on the tall legs", "57 lb on the standard legs, 68 lb on the tall legs"
   * (https://www.concept2.com/ergs/rowerg).
   */
  export const LEGS: Readonly<
    Record<Legs, Readonly<Partial<Record<Dimension, number>>>>
  > = ROWING_MACHINE_LEGS;

  /**
   * The parameters: the legs and the measured assembly dimensions in value inside
   * its band.
   */
  export interface IParams extends Record<Exclude<Dimension, "length" | "width" | "seatHeight" | "mass">, number> {
    location: IAutoMovieCompilerLocation;
    /** Concept2's legs; drawn from the seed when absent. */
    legs?: Legs;

    /** The model's id, unique in a scene; `rowingMachine` when absent. */
    id?: string;
  }

  /** The band of each free dimension. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>> = ROWING_MACHINE_BANDS;

}
