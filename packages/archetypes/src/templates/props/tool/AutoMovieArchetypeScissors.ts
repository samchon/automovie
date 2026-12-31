import type { AutoMovieModelUnit, IAutoMovieCompilerLocation, IAutoMovieModelDeclaration, IAutoMoviePart, IAutoMoviePartAssembly, IAutoMoviePartUse } from "@automovie/interface";

import { declareScissorsPart } from "../../../internal/templates/scissors/declareScissorsPart";

/** Declares a pair of scissors on one pivot. */
export namespace AutoMovieArchetypeScissors {
  /** The affordance ids. */
  export type Affordance = "pivot" | "fingerRing" | "thumbRing" | "cutEdge" | "tip";

  /** The dimensions. */
  export type Dimension = keyof ISize;

  /** What of the scissors has a colour of its own. */
  export type Colored = "lowerBlade" | "upperBlade" | "lowerRing" | "upperRing";

  /** The authored colours of scissors. */
  export const COLORS: Readonly<Record<Colored, string>> = {
    lowerBlade: "#c9ccd0", upperBlade: "#b9bcc0", lowerRing: "#2c2f33", upperRing: "#2c2f33",
  };

  /** The scissors' size, metres, degrees and kilograms. */
  export interface ISize {
    length: number;
    blade: number;
    bladeWidth: number;
    thickness: number;
    overlap: number;
    ring: number;
    bow: number;
    bowHeight?: number;
    screw?: number;
    opening: number;
    mass: number;
  }

  /** Source location, sizes and colors. */
  export interface IParams {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    fixed?: Readonly<Partial<ISize>>;
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Units of the dimensions. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    length: "m", blade: "m", bladeWidth: "m", thickness: "m", overlap: "m", ring: "m",
    bow: "m", bowHeight: "m", screw: "m", opening: "degrees", mass: "kg",
  };

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Sizes, handles and mass of scissors. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly handedness?: "right" | "left";
    readonly fingerHandle?: IAutoMoviePart | IAutoMoviePartUse;
    readonly thumbHandle?: IAutoMoviePart | IAutoMoviePartUse;
    readonly lowerBlade?: IAutoMoviePart | IAutoMoviePartUse;
    readonly upperBlade?: IAutoMoviePart | IAutoMoviePartUse;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly kg?: number;
  }

  /**
   * Declare scissors lying flat and shut with the pivot at the origin.
   *
   * @param params What differs from the household scissors.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareScissorsPart(params, COLORS, UNITS);
  }
}
