import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { FROG_REFERENCE } from "../../../internal/frog-geometry/FROG_REFERENCE";
import { FROG_UNITS } from "../../../internal/frog-geometry/FROG_UNITS";
import { createFrogArchetype } from "../../../internal/frog-geometry/createFrogArchetype";

/** Declares a sitting frog with folded hind legs. */
export namespace AutoMovieArchetypeFrog {
  /**
   * Declare a frog sitting ready to hop: a round body and head, hind legs
   * folded in three bones beside it and forelegs in two.
   *
   * The frog faces `+Z` with its feet on the floor at height zero. The root
   * link is the trunk, whose centre stands 0.32 of the length above the
   * floor: give a hop that height as its `leg`. Every other size is an
   * authored share of the length.
   *
   * @param params Source location, optional scene ID and the measurements.
   * @param seed Compiler seed recorded with the draw.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeFrog.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeFrog.Affordance,
    AutoMovieArchetypeFrog.Dimension
  > {
    return createFrogArchetype(params, seed);
  }

  /**
   * Places and controls:
   *
   * - `<side>HindJoint1` to `<side>HindJoint3`: the hip, knee and ankle of a
   *   hind leg; `+X` is left.
   * - `<side>ForeJoint1` and `<side>ForeJoint2`: the shoulder and elbow of a
   *   foreleg.
   * - The feet are the entity's effectors `leftHind`, `rightHind`, `leftFore`
   *   and `rightFore`.
   */
  export type Affordance = `${string}Joint${number}`;

  /**
   * The measurements, metres except where stated:
   *
   * - `length`: from the snout to the vent.
   * - `mass`: the whole frog, kilograms.
   */
  export type Dimension =
    | "length"
    | "mass";

  /** Source location, optional scene ID and the measurements. */
  export interface IParams extends Record<Dimension, number> {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `frog`. */
    id?: string;
  }

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    FROG_UNITS;

  /** One authored layout to pass to {@link create}; it was not measured. */
  export const REFERENCE: Readonly<Record<Dimension, number>> =
    FROG_REFERENCE;
}
