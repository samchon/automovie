import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieModelUnit } from "@automovie/interface";

import { POLO_MALLET_UNITS } from "../../../internal/sport-implements/POLO_MALLET_UNITS";
import { createPoloMalletArchetype } from "../../../internal/sport-implements/createPoloMalletArchetype";

/** Public operations for Auto Movie Archetype Polo Mallet. */
export namespace AutoMovieArchetypePoloMallet {
  /**
   * The affordance ids:
   *
   * - `grip`: the grip, taken from `-Z`, its length along the shaft.
   * - `sling`: the wrist loop at the grip's end.
   * - `head`: the head's centre, its `+Y` down the shaft's line out of the
   *   mallet.
   * - `face`: the head's forehand side toward `+Z`.
   */
  export type Affordance = "grip" | "sling" | "head" | "face";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `length`: from the head's underside to the grip's end.
   * - `headLength`: the head from end to end.
   * - `headDiameter`: the head across.
   * - `gripDiameter`: the grip's.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "length"
    | "headLength"
    | "headDiameter"
    | "gripDiameter"
    | "mass";

  /** The parameters: any free dimension fixed to a value inside its band. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    location: IAutoMovieCompilerLocation;
    /** Density relative to the unweighted parts of this model. */
    headDensity: number;
    caneDiameter: number;
    gripLength: number;
    slingHeight: number;
    length: number;
    headLength: number;
    headDiameter: number;
    gripDiameter: number;
    mass: number;
    /** The model's id, unique in a scene; `poloMallet` when absent. */
    id?: string;
  }

  /**
   * A polo mallet: a cane shaft with a rubber-wrapped grip and a wrist sling at
   * its top, and a cigar-shaped head set across its foot, struck with the
   * head's long side.
   *
   * It stands on its head at the origin, the shaft straight up along `+Y` to
   * the grip's end, the head lying along `X`. `grip` is the grip the hand
   * closes on; `sling` the loop at the grip's end the wrist passes through;
   * `head` the head's centre, its `+Y` running out of the mallet down the
   * shaft's line, the working point a swing carries through the ball (`tip`);
   * `face` the head's side toward `+Z`, its `+Y` out of it, the striking side
   * of a forehand (a backhand strikes with the other side).
   *
   * @param params Any dimension the author fixes.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypePoloMallet.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypePoloMallet.Affordance,
    AutoMovieArchetypePoloMallet.Dimension
  > {
    return createPoloMalletArchetype(params, seed);
  }

  /** Each dimension's unit. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = POLO_MALLET_UNITS;
}
