import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBend,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { POLO_MALLET_REFERENCE } from "../../../internal/sport-implements/POLO_MALLET_REFERENCE";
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
   * - `whip<k>`: the cane's hinges from the head up, and `headSeat`, the seat
   *   that carries the head on the lowest link; both only with a measured
   *   `whip`.
   */
  export type Affordance =
    | "grip"
    | "sling"
    | "head"
    | "face"
    | "headSeat"
    | `whip${number}`;

  /**
   * The free dimensions, metres unless stated:
   *
   * - `length`: from the head's underside to the grip's end, measured with the head
   *   level.
   * - `headLength`: the head from end to end.
   * - `headDiameter`: the head across.
   * - `headLean`: degrees the head's end at `+X` rises from a right angle to the
   *   cane; level when absent.
   * - `caneDiameter`: the cane's.
   * - `gripLength`, `gripDiameter`: the grip's.
   * - `slingHeight`: the wrist loop from the grip's end down.
   * - `slingDiameter`: its cord's.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "length"
    | "headLength"
    | "headDiameter"
    | "headLean"
    | "caneDiameter"
    | "gripLength"
    | "gripDiameter"
    | "slingHeight"
    | "slingDiameter"
    | "mass";
  /** The parameters: the sizes of one mallet, as its author measured it. */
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
    /**
     * How the cane whips, as measured: the length that bends from the head up, and
     * how near its ends come. Absent, the cane is stiff.
     */
    whip?: Omit<IAutoMovieModelBend, "id" | "part" | "about">;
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
   * of a forehand (a backhand strikes with the other side). A cane with a
   * measured `whip` bends about `X`, fore and aft of the swing.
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
  /** What a dimension is where the author states none. */
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> =
    POLO_MALLET_REFERENCE;
}
