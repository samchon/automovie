import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { KERB_BANDS } from "../../../internal/street-fixtures/KERB_BANDS";
import { KERB_UNITS } from "../../../internal/street-fixtures/KERB_UNITS";
import { createKerb } from "../../../internal/street-fixtures/createKerb";

/** Public operations for Auto Movie Archetype Kerb. */
export namespace AutoMovieArchetypeKerb {
  /**
   * The kinds:
   *
   * - `kerb`: a road kerb unit, its upstand the step's height.
   * - `step`: a single free-standing step, its riser the step's height.
   */
  export type Kind = "kerb" | "step";

  /**
   * The affordance ids:
   *
   * - `top`: the top face, facing up.
   * - `edge`: the top's front edge along `+X`, `+Z` out of the face below.
   */
  export type Affordance = "top" | "edge";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `height`: the top above the ground, a kerb's upstand or a step's riser.
   * - `unitHeight`: a kerb's whole height, its bedded part included.
   * - `depth`: the block front to back, a kerb's width or a step's tread.
   * - `length`: along `X`.
   * - `batterWidth`, `batterHeight`: how far a battered front leans back at the
   *   top, and how far below the top it begins.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "height"
    | "unitHeight"
    | "depth"
    | "length"
    | "batterWidth"
    | "batterHeight"
    | "mass";

  /**
   * The parameters: the kind, and any dimension the author states in place of
   * its published figure. The two batter dimensions go together. Without them
   * the front is upright: the read kerb is a half battered one, but its sheet
   * gives only the outside sizes. A step states no `unitHeight`.
   */
  export interface IParams extends Partial<Record<Dimension, number>> {
    location?: IAutoMovieCompilerLocation;
    /** Which one. */
    kind: Kind;

    /** The model's id, unique in a scene; `kerb` when absent. */
    id?: string;
  }

  /**
   * A single raised step a foot goes up or over: a road kerb or a free-standing
   * step.
   *
   * The kerb extends below the road by what its whole height leaves over its
   * upstand. The block is centred on `X` with its back face at the origin's
   * `Z` and its front face toward `+Z`, the side it is approached from, its top
   * at the drawn height. `top` is the top face, facing up, where a foot lands;
   * `edge` the top's front edge, along `+X` with `+Y` up and `+Z` out of the
   * face below, which a foot clears going up or a stepping-over act clears
   * going across.
   *
   * @param params The kind and any dimension the author fixes.
   * @param seed Draws within each free dimension's band.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeKerb.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeKerb.Affordance,
    AutoMovieArchetypeKerb.Dimension
  > {
    return createKerb(params, seed);
  }

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    kerb: true,
    step: true,
  });

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = KERB_UNITS;

  /** The published range of each dimension the author leaves out, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = KERB_BANDS;
}
