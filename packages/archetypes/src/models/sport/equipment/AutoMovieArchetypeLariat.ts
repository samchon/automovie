import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieModelUnit } from "@automovie/interface";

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
   * - `mass`: kilograms.
   */
  export type Dimension = "length" | "diameter" | "loop" | "spoke" | "mass";

  /** The parameters: any free dimension fixed to a value inside its band. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    location: IAutoMovieCompilerLocation;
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
   * It lies open on the floor: the loop a circle of the drawn diameter centred
   * over the origin in the `XZ` plane, the hondo at its `+Z` point, the spoke
   * running from it along `+Z`, and the coils lying beyond. The rope is rigid
   * here: an act swings, throws and settles the loop by posing it. `spoke` is
   * the swinging hand's hold, at the spoke's far end where the hand takes loop
   * and spoke together; `coils` is the tail the rein hand holds; `hondo` is the
   * eye; `loop` the loop's centre, its `+Y` the loop's normal.
   *
   * @param params Any dimension the author fixes.
   * @param seed Supply a seed for any unfixed choices or measurements.Draws within each free dimension's band. Omit for midpoints.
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

  }
