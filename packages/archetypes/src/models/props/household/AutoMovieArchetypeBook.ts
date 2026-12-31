import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { BOOK_COLORS } from "../../../internal/handheld-accessories/BOOK_COLORS";
import { STATIONERY_DRAW_UNITS } from "../../../internal/handheld-accessories/STATIONERY_DRAW_UNITS";
import type { StationeryDrawDimension } from "../../../internal/handheld-accessories/StationeryDrawDimension";
import { createBookArchetype } from "../../../internal/handheld-accessories/createBookArchetype";
import { declareBookPart } from "../../../internal/household-parts/declareBookPart";
import { FITTING_DETAILS } from "../../../internal/prop-detail/FITTING_DETAILS";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Constructs a closed book with independently moving cover and leaf. */
export namespace AutoMovieArchetypeBook {
  /**
   * Build a closed book resting on its back at model Y zero.
   *
   * The spine grip stays at `-X`. The `hinge` opens the book at its middle and
   * carries the front pages with their edge and the front cover; `cover` opens
   * that cover alone, with its face and its own edge; and `page` carries a
   * separate leaf and its edge grip. Each has 180 degrees of authored travel.
   *
   * @param params The source, variant and physical measurements.
   * @param seed Selects unspecified catalogue values.
   * @returns A stationery declaration for the model compiler.
   */
  export function create(
    params: AutoMovieArchetypeBook.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeBook.Affordance,
    StationeryDrawDimension
  > {
    const { detail, ...physical } = params;
    return dressModel(
      createBookArchetype(physical, seed),
      detail,
      FITTING_DETAILS.book,
    );
  }

  /**
   * Fixed spine `grip`, the front half's `hinge` with `edge`, the front `cover`
   * with `face` and `cover-edge`, and separate leaf `page` with `page-edge`.
   */
  export type Affordance =
    | "cover"
    | "cover-edge"
    | "edge"
    | "face"
    | "grip"
    | "hinge"
    | "page"
    | "page-edge";

  /**
   * Closed width across X, length along Z and thickness along Y in metres. Mass
   * is in kilograms. The separate turning leaf is measured in metres.
   */
  export type Dimension = "length" | "mass" | "thickness" | "width" | "leaf";

  /** What of a book has a colour of its own. */
  export type Colored = keyof typeof BOOK_COLORS;

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = BOOK_COLORS;

  /** Measurements for one physical specimen. */
  export interface IParams extends Record<Dimension, number>, AutoMovieArchetypeDetail.IOptions {
    location?: IAutoMovieCompilerLocation;
    id?: string;

    /** The thickness of one cover, metres; a paperback's 0.3 mm when absent. */
    cover?: number;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Reference paperback specimen for callers without a
   * measured book: 133 by 206 mm closed footprint, 24 mm thickness, 0.1 mm
   * turning leaf and 0.25 kg mass. Pass all five dimensions explicitly to
   * `create`; they remain required inputs, not defaults.
   */
  export const REFERENCE: Readonly<Pick<IParams, Dimension>> = {
    length: 0.206,
    width: 0.133,
    thickness: 0.024,
    leaf: 0.0001,
    mass: 0.25,
  };

  /** The unit of each dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    STATIONERY_DRAW_UNITS;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Sizes and mass of a book. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass"> | "cover", PartMeasure>>> {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Mass, kilograms. Absent, the book of {@link REFERENCE} has its own and any other one weighs as much for its size. */
    readonly kg?: number;
  }

  /**
   * Declare a closed book on its back about the origin, its spine at `-X`.
   *
   * Each of its three hinges along the spine opens by 180 degrees: `hinge` the front pages
   * with their `edge` and the front cover, `cover` that cover alone with its `face` and its
   * `cover-edge`, and `page` one leaf with its `page-edge`. The `grip` stays at the spine.
   *
   * @param params What differs from {@link REFERENCE}; a `cover` is 0.3 mm thick when absent.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareBookPart(params, REFERENCE);
  }
}
