import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSheet,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareTissuePart } from "../../../internal/templates/tissue/declareTissuePart";

/** Constructs a flat tissue with a centred pinch and upward wiping surface. */
export namespace AutoMovieArchetypeTissue {
  /** Centred precision `grip` through the thickness and upward wiping `face`. */
  export type Affordance = "face" | "grip";

  /** Length along Z, width along X and Y thickness in metres. Mass is in kilograms. */
  export type Dimension = "length" | "width" | "thickness" | "mass";

  /** What of a tissue has a colour of its own. */
  export type Colored = "sheet";

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = {
    sheet: "#f6f4f0",
  };

  /** Measured inputs for the selected specimen. */
  export interface IParams {
    location?: import("@automovie/interface").IAutoMovieCompilerLocation;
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
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    length: "m",
    width: "m",
    thickness: "m",
    mass: "kg",
  };

  /** Reference specimen measurements in metres and kilograms. */
  export const REFERENCE: Readonly<Pick<IParams, "length" | "width" | "thickness" | "mass">> = {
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
    readonly kg?: number;
    readonly sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a tissue that lies flat on the origin, its width along `X` and its length along `Z`.
   *
   * @param params What differs from {@link REFERENCE}.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareTissuePart(params, REFERENCE, COLORS);
  }
}
