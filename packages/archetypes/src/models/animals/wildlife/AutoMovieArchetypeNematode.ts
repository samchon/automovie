import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { NEMATODE_REFERENCE } from "../../../internal/nematode-geometry/NEMATODE_REFERENCE";
import { NEMATODE_UNITS } from "../../../internal/nematode-geometry/NEMATODE_UNITS";
import { createNematodeArchetype } from "../../../internal/nematode-geometry/createNematodeArchetype";

/** Declares a large roundworm as a chain of links. */
export namespace AutoMovieArchetypeNematode {
  /**
   * Declare a roundworm lying straight on the floor, thickest in the middle
   * and tapering to both ends.
   *
   * The head's tip is at the origin and the body runs along `-Z`, as a body
   * wave reads a chain. The authored size is that of a large parasitic
   * roundworm, visible without a lens; state smaller sizes for a soil
   * nematode.
   *
   * @param params Source location, optional scene ID and the measurements.
   * @param seed Compiler seed recorded with the draw.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeNematode.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeNematode.Affordance,
    AutoMovieArchetypeNematode.Dimension
  > {
    return createNematodeArchetype(params, seed);
  }

  /**
   * Places and controls:
   *
   * - `segment1` to `segment11`: the hinge ahead of each link but the first,
   *   about `+Y`, 60 degrees either way. The first link rides the root.
   */
  export type Affordance = `segment${number}`;

  /**
   * The measurements, metres except where stated:
   *
   * - `length`: from the head's tip to the tail's.
   * - `diameter`: the body at its thickest.
   * - `mass`: the whole worm, kilograms.
   */
  export type Dimension =
    | "length"
    | "diameter"
    | "mass";

  /** Source location, optional scene ID and the measurements. */
  export interface IParams extends Record<Dimension, number> {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `nematode`. */
    id?: string;
  }

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    NEMATODE_UNITS;

  /** One authored layout to pass to {@link create}; it was not measured. */
  export const REFERENCE: Readonly<Record<Dimension, number>> =
    NEMATODE_REFERENCE;
}
