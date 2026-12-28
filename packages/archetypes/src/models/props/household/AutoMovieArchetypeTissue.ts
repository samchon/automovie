import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSheet,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { GROOMING_PROP_DRAW_UNITS } from "../../../internal/handheld-accessories/GROOMING_PROP_DRAW_UNITS";
import type { GroomingPropDrawDimension } from "../../../internal/handheld-accessories/GroomingPropDrawDimension";
import { TISSUE_COLORS } from "../../../internal/handheld-accessories/TISSUE_COLORS";
import { createTissueArchetype } from "../../../internal/handheld-accessories/createTissueArchetype";
import { declareTissuePart } from "../../../internal/household-parts/declareTissuePart";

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

  /** A size of a part in metres, or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What a tissue is made of as a part. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** Its mass, kilograms. Absent, that of {@link REFERENCE}, or of its area where a size differs. */
    readonly kg?: number;

    /** What was measured of the paper, its warp along the length; absent, the tissue lies stiff. */
    readonly sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a tissue that lies flat on the origin, its width along `X` and its length along `Z`.
   *
   * It has `grip`, the pinch in its middle, and `face`, all of its upper side. Each of the two is
   * also a port at which another object holds it.
   *
   * @param params What differs from {@link REFERENCE}.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareTissuePart(params, REFERENCE);
  }
}
