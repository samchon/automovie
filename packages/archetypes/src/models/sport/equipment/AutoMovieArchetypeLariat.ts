import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { LARIAT_REFERENCE } from "../../../internal/sport-implements/LARIAT_REFERENCE";
import { LARIAT_SEGMENTS } from "../../../internal/sport-implements/LARIAT_SEGMENTS";
import { LARIAT_UNITS } from "../../../internal/sport-implements/LARIAT_UNITS";
import { createLariatArchetype } from "../../../internal/sport-implements/createLariatArchetype";

/** Public operations for Auto Movie Archetype Lariat. */
export namespace AutoMovieArchetypeLariat {
  /**
   * The affordance ids:
   *
   * - `spoke`: the swinging hand's hold on loop and spoke together.
   * - `coils`: the tail the rein hand holds.
   * - `hondo`: the eye the loop runs through.
   * - `loop`: the loop's centre, its `+Y` the loop's normal.
   */
  export type Affordance = "spoke" | "coils" | "hondo" | "loop";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `length`: the whole rope.
   * - `diameter`: the rope's.
   * - `loop`: the open loop's diameter.
   * - `spoke`: from the hondo to the hand.
   * - `hondoLength`: the eye from outside to outside.
   * - `coilRadius`: the coiled tail's, to the rope's middle.
   * - `slack`: from the swinging hand to the coil.
   * - `holdLength`: the rope one hand takes.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "length"
    | "diameter"
    | "loop"
    | "spoke"
    | "hondoLength"
    | "coilRadius"
    | "slack"
    | "holdLength"
    | "mass";
  /** The parameters: the rope and how it is held, as its author measured it. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    location?: IAutoMovieCompilerLocation;
    length: number;
    diameter: number;
    loop: number;
    spoke: number;
    mass: number;
    hondoLength: number;
    coilRadius: number;
    /** Whole turns in the tail coil.
     *
     * @type uint32
     * @minimum 1
     */
    turns: number;
    /** The model's id, unique in a scene; `lariat` when absent. */
    id?: string;
  }

  /**
   * A lariat, a roper's catch rope: a loop running through the hondo, the eye
   * tied at the rope's working end, the spoke from the hondo back to the
   * swinging hand, and the coiled tail the other hand holds with the reins.
   *
   * It lies open on the floor: the loop a circle centred over the origin, the
   * hondo an eye standing across it at its `+Z` point, the spoke running from it
   * along `+Z`, and the coils lying beyond. The loop passes over the eye's lower
   * strand, so it tips by one rope's thickness over its width. The rope is rigid
   * here: an act swings, throws and settles the loop by posing it. `spoke` is
   * the swinging hand's hold, at the spoke's far end where the hand takes loop
   * and spoke together; `coils` is the tail the rein hand holds; `hondo` is the
   * eye; `loop` the loop's centre, its `+Y` the loop's normal.
   *
   * @param params Any dimension the author fixes.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeLariat.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeLariat.Affordance,
    AutoMovieArchetypeLariat.Dimension
  > {
    return createLariatArchetype(params, seed);
  }

  /** Rods a circle of rope is drawn with. */
  export const SEGMENTS: number = LARIAT_SEGMENTS;

  /** Each dimension's unit. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = LARIAT_UNITS;
  /** What a dimension is where the author states none. */
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> =
    LARIAT_REFERENCE;
}
