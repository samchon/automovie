import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSheet,
} from "@automovie/interface";

import { GROOMING_PROP_DRAW_UNITS } from "../../../internal/handheld-accessories/GROOMING_PROP_DRAW_UNITS";
import type { GroomingPropDrawDimension } from "../../../internal/handheld-accessories/GroomingPropDrawDimension";
import { TISSUE_COLORS } from "../../../internal/handheld-accessories/TISSUE_COLORS";
import { createTissueArchetype } from "../../../internal/handheld-accessories/createTissueArchetype";

/** Constructs a flat tissue with a centred pinch and upward wiping surface. */
export namespace AutoMovieArchetypeTissue {
  /**
   * Build a flat tissue centred in the XZ plane with its bottom at Y zero.
   *
   * The `grip` lies halfway through the sheet at its centre and the `face`
   * covers the full upper surface.
   *
   * @param params Source and specimen measurements in metres, kilograms and degrees.
   * @param seed Optional stream for catalogue choices and tube length.
   * @returns The model declaration with grip and working contacts.
   */
  export function create(
    params: AutoMovieArchetypeTissue.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeTissue.Affordance,
    GroomingPropDrawDimension
  > {
    return createTissueArchetype(params, seed);
  }

  /** Centred precision `grip` through the thickness and upward wiping `face`. */
  export type Affordance = "face" | "grip";

  /**
   * Length along Z, width along X and Y thickness in metres. Mass is in
   * kilograms.
   */
  export type Dimension = "length" | "width" | "thickness" | "mass";

  /** What of a tissue has a colour of its own. */
  export type Colored = keyof typeof TISSUE_COLORS;

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = TISSUE_COLORS;

  /** Measured inputs for the selected specimen. */
  export interface IParams {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    length: number;
    width: number;
    thickness: number;
    mass: number;
    /** What was measured of the paper; absent, the tissue lies stiff. */
    sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Metres for lengths, kilograms for the mass and degrees for a turn. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    GROOMING_PROP_DRAW_UNITS;

  /**
   * Reference specimen measurements in metres and kilograms, for display and
   * for callers without a measured tissue.
   */
  export const REFERENCE: Readonly<
    Pick<IParams, "length" | "width" | "thickness" | "mass">
  > = {
    length: 0.203,
    width: 0.213,
    thickness: 0.0005,
    mass: 0.0016,
  };
}
