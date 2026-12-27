import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { LIDDED_CASE_BANDS } from "../../../internal/container-geometry/LIDDED_CASE_BANDS";
import { LIDDED_CASE_BUILD } from "../../../internal/container-geometry/LIDDED_CASE_BUILD";
import { LIDDED_CASE_COLORS } from "../../../internal/container-geometry/LIDDED_CASE_COLORS";
import { LIDDED_CASE_MODELS } from "../../../internal/container-geometry/LIDDED_CASE_MODELS";
import { LIDDED_CASE_UNITS } from "../../../internal/container-geometry/LIDDED_CASE_UNITS";
import { createLiddedCaseArchetype } from "../../../internal/container-geometry/createLiddedCaseArchetype";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { PROP_DETAILS } from "../../../internal/prop-detail/PROP_DETAILS";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** A plywood case that holds a load under a hinged lid. */
export namespace AutoMovieArchetypeLiddedCase {
  /**
   * Build a case of six boards whose lid is hinged along the top of the back.
   *
   * The bottom rests at Y zero and the front faces +Z. The lid is one flat
   * board of the wall's thickness and opens about the joint `lid` from shut at zero to
   * its stop. Two latches at the front turn down off the lid, which must be done
   * before it opens. Latches and corner strips stand out of the stated sizes.
   *
   * @param params Scene ID and fixed dimensions.
   * @param seed Optional stream for this declaration.
   * @returns The case, its cavity and the lid that retains a load.
   */
  export function create(
    params: AutoMovieArchetypeLiddedCase.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeLiddedCase.Affordance,
    AutoMovieArchetypeLiddedCase.Dimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createLiddedCaseArchetype(own, seed),
      detail,
      PROP_DETAILS.liddedCase,
    );
  }

  /**
   * The affordance ids:
   *
   * - `lid`: the lid's joint, whose positive angle opens it.
   * - `inside`: the room between the boards, shut by `lid`.
   * - `lidGrip`: the lid's front edge, pinched across the board to lift it.
   * - `top`: the lid's upper face, on which another object rests.
   * - `label`: the same face for a printed mark, which turns with the lid.
   * - `leftGrip`, `rightGrip`: the +X and -X walls, which two hands carry it by.
   * - `leftLatch`, `rightLatch`: the latches' joints, shut at zero, each turning
   *   down off the lid.
   * - `leftLatchGrip`, `rightLatchGrip`: the upper edge of each latch, pinched to turn it.
   */
  export type Affordance =
    | "lid"
    | "inside"
    | "lidGrip"
    | "top"
    | "label"
    | "leftGrip"
    | "rightGrip"
    | "leftLatch"
    | "rightLatch"
    | "leftLatchGrip"
    | "rightLatchGrip";

  /** How a case is made, metres and degrees. */
  export interface IBuild {
    /** Where the stop hinge holds the lid. */
    opening: number;

    /** The two latches. */
    latch: ILatch;

    /** The angle strips along the upright edges. */
    corner: ICorner;
  }

  /** One latch, a plate over a keeper on the lid. */
  export interface ILatch {
    /** The share of its turn after which it lets the lid go. */
    release: number;

    /** Distance between the two as a share of the case's width. */
    apart: number;

    width: number;

    /** Height of the plate, from its joint up to the lid's top. */
    height: number;

    /** Thickness of plate, base and keeper. */
    thickness: number;

    /** Height of the base it turns on, as a share of the plate's. */
    base: number;

    /** Width of the keeper on the lid, as a share of the plate's. */
    keeper: number;

    /** How far it turns down. */
    turn: number;
  }

  /** One strip. */
  export interface ICorner {
    /** Breadth on either side of the edge. */
    leg: number;
    thickness: number;
  }

  /** The build of a case whose author states none. */
  export const BUILD: Readonly<IBuild> = LIDDED_CASE_BUILD;

  /** What has a color of its own: the `boards`, and the `fittings`, its latches and strips. */
  export type Colored = "boards" | "fittings";

  /** The colors where the author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = LIDDED_CASE_COLORS;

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

  /** Optional scene ID, a maker's case or a specimen's own sizes, and build. */
  export interface IParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Partial<Record<Dimension, number>> {
    readonly location?: IAutoMovieCompilerLocation;
    /** Select a complete maker row or a separately measured six-board case. */
    readonly model: keyof typeof LIDDED_CASE_MODELS | "specimen";
    /** Scene model id. Uses `liddedCase` when omitted. */
    id?: string;

    /** What the case is made to, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** The range of each dimension over the makers' cases. A specimen may leave it. */
  export const BANDS: Readonly<Record<Dimension, IAutoMovieModelBand>> =
    LIDDED_CASE_BANDS;

  /**
   * The names a caller may choose from, by the parameter that takes them. A `specimen`,
   * of which the author states the sizes, is not among them.
   */
  export const CHOICES = {
    model: kindsOf(LIDDED_CASE_MODELS),
  } as const;
}
