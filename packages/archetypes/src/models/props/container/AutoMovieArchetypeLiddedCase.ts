import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration } from "@automovie/interface";
import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
} from "@automovie/interface";

import { LIDDED_CASE_BANDS } from "../../../internal/container-geometry/LIDDED_CASE_BANDS";
import { LIDDED_CASE_UNITS } from "../../../internal/container-geometry/LIDDED_CASE_UNITS";
import { createLiddedCaseArchetype } from "../../../internal/container-geometry/createLiddedCaseArchetype";

/** A plywood case that holds a load under a hinged lid. */
export namespace AutoMovieArchetypeLiddedCase {
  /**
   * Build a case of six boards whose lid is hinged along the top of the back.
   *
   * The bottom rests at Y zero and the front faces +Z. The lid is one flat
   * board of the wall's thickness and opens about `hinge` from shut at zero to
   * the 95 degrees of a case's stop hinge.
   *
   * @param params Scene ID and fixed dimensions.
   * @param seed Optional stream for this declaration.
   * @returns The case, its cavity and the hinge that retains a load.
   */
  export function create(
    params: AutoMovieArchetypeLiddedCase.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeLiddedCase.Affordance,
    AutoMovieArchetypeLiddedCase.Dimension
  > {
    return createLiddedCaseArchetype(params, seed);
  }

  /**
   * The affordance ids:
   *
   * - `hinge`: the lid's joint, whose positive angle opens it.
   * - `inside`: the room between the boards, shut by `hinge`.
   * - `lid`: the lid's front edge, pinched across the board to lift it.
   * - `top`: the lid's upper face, on which another object rests.
   * - `label`: the same face for a printed mark, which turns with the lid.
   * - `left`, `right`: the +X and -X walls, which two hands carry it by.
   */
  export type Affordance =
    | "hinge"
    | "inside"
    | "lid"
    | "top"
    | "label"
    | "left"
    | "right";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `width`, `height`, `depth`: outside, along `+X`, `+Y` and `+Z`.
   * - `wall`: the thickness of every board.
   * - `mass`: the empty case, kilograms.
   */
  export type Dimension = "width" | "height" | "depth" | "wall" | "mass";

  /** Each dimension's unit, which its band shares. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    LIDDED_CASE_UNITS;

  /** Optional scene ID and fixed dimensions within their bands. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    readonly location: IAutoMovieCompilerLocation;
    /** Select a complete maker row or a separately measured six-board case. */
    readonly model: "thon60" | "flyht120" | "specimen";
    /** Scene model id. Uses `liddedCase` when omitted. */
    id?: string;
  }

  /** The band of each dimension. */
  export const BANDS: Readonly<Record<Dimension, IAutoMovieModelBand>> =
    LIDDED_CASE_BANDS;
}
