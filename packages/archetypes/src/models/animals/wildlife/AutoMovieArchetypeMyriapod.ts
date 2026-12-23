import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { MYRIAPOD_REFERENCE } from "../../../internal/myriapod-geometry/MYRIAPOD_REFERENCE";
import { MYRIAPOD_UNITS } from "../../../internal/myriapod-geometry/MYRIAPOD_UNITS";
import { createMyriapodArchetype } from "../../../internal/myriapod-geometry/createMyriapodArchetype";

/** Declares a large centipede of twelve segments. */
export namespace AutoMovieArchetypeMyriapod {
  /**
   * Declare a centipede lying straight on its legs: twelve equal body
   * segments, the first with a head and two feelers and each of the others
   * with one pair of legs.
   *
   * The front of the first segment stands over the origin and the body runs
   * along `-Z`, so a path leads it by the head. Every size beside the length
   * is an authored share of one segment. A real centipede has more; twelve is
   * a choice.
   *
   * @param params Source location, optional scene ID and the measurements.
   * @param seed Compiler seed recorded with the draw.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeMyriapod.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeMyriapod.Affordance,
    AutoMovieArchetypeMyriapod.Dimension
  > {
    return createMyriapodArchetype(params, seed);
  }

  /**
   * Places and controls:
   *
   * - `segment2` to `segment12`: the hinge between a segment and the one
   *   ahead, about `+Y`, 60 degrees either way. The first segment rides the
   *   root.
   * - `<side>Leg<n>Joint1` and `<side>Leg<n>Joint2`: the hip and knee of the
   *   legs on segment `n + 1`. The hip turns every way; the knee only flexes,
   *   in the leg's own upright plane.
   * - The feet are the entity's effectors `leftLeg1` to `rightLeg11`.
   */
  export type Affordance = `segment${number}` | `${string}Joint${number}`;

  /**
   * The measurements, metres except where stated:
   *
   * - `length`: the body from its front to its last segment, without the
   *   feelers.
   * - `mass`: the whole animal, kilograms.
   */
  export type Dimension =
    | "length"
    | "mass";

  /** Source location, optional scene ID and the measurements. */
  export interface IParams extends Record<Dimension, number> {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `myriapod`. */
    id?: string;
  }

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    MYRIAPOD_UNITS;

  /** One authored layout to pass to {@link create}; it was not measured. */
  export const REFERENCE: Readonly<Record<Dimension, number>> =
    MYRIAPOD_REFERENCE;
}
