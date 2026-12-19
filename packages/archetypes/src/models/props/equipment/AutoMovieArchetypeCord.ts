import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { CORD_BANDS } from "../../../internal/textile-geometry/CORD_BANDS";
import { CORD_UNITS } from "../../../internal/textile-geometry/CORD_UNITS";
import { createCord } from "../../../internal/textile-geometry/createCord";

/** A line held in the hands: a rope or a shoelace. */
export namespace AutoMovieArchetypeCord {
  /**
   * A line held in the hands: a rope or a shoelace.
   *
   * It lies straight on the floor along `X`, centred over the origin, its axis
   * one radius up: the line at rest, unstrained. A soft law laying, pulling or
   * knotting it reads the centreline's ends from `firstEnd` and `secondEnd`, and
   * the diameter and the mass per metre from `dimensions`.
   *
   * @param params The model, and any dimension the author fixes.
   * @param seed Draws within each free dimension's band. Omit for midpoints.
   * @returns The admitted model or independent authored input findings.
   */
  export function create(
    params: AutoMovieArchetypeCord.IParams,
    seed?: number,
  ): AutoMovieArchetype.IConstruction<
    AutoMovieArchetypeCord.Affordance,
    AutoMovieArchetypeCord.Dimension
  > {
    return createCord(params, seed);
  }

  /**
   * The lines:
   *
   * - `rope`: a fibre rope pulled hand over hand.
   * - `lace`: a shoelace.
   */
  export type Model = "rope" | "lace";

  /** Every model. */
  export const MODELS: readonly Model[] = ["rope", "lace"];

  /**
   * The affordance ids, `firstEnd` at the `+X` end and `secondEnd` at the `-X`
   * end: each a handle at that end of the line, on its axis, `+X` along the line
   * out past the end and `+Y` up, held round the line's diameter, a rope in a
   * power grip and a lace in a precision pinch.
   */
  export type Affordance = "firstEnd" | "secondEnd";

  /**
   * The free dimensions:
   *
   * - `length`: end to end, metres.
   * - `diameter`: the line's thickness, metres.
   * - `linearMass`: its mass per metre, `kg/m`.
   */
  export type Dimension = "length" | "diameter" | "linearMass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    CORD_UNITS;

  /** The parameters: the model and any free dimension fixed inside its band. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** The line. */
    model: Model;

    /** The model's id, unique in a scene; the model's name when absent. */
    id?: string;
  }

  /** The band of each free dimension, by model. */
  export const BANDS: Readonly<
    Record<Model, Readonly<Record<Dimension, IAutoMovieModelBand>>>
  > = CORD_BANDS;
}
