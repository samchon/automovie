import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { AutoMovieArchetypeMatter } from "../../primitives/physics/AutoMovieArchetypeMatter";
import { declareFryingPanPart } from "../../internal/templates/fryingpan/declareFryingPanPart";

/** Declares a sloped skillet with a long handle and an optional helper loop. */
export namespace AutoMovieArchetypeFryingPan {
  /** Places and controls of the skillet. */
  export type Affordance = "grip" | "helperGrip" | "inside" | "edge";

  /** Measurements of the skillet. */
  export type Dimension =
    | PrimaryDimension
    | "helperHandleLength"
    | "helperHandleWidth"
    | "helperHandleThickness";

  /** Measurements the pan always has. */
  export type PrimaryDimension =
    | "diameter" | "depth" | "floorDiameter" | "wallThickness"
    | "handleLength" | "handleRise" | "handleWidth" | "handleThickness" | "mass";

  /** Every measurement's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    diameter: "m", depth: "m", floorDiameter: "m", wallThickness: "m",
    handleLength: "m", handleRise: "m", handleWidth: "m", handleThickness: "m",
    helperHandleLength: "m", helperHandleWidth: "m", helperHandleThickness: "m", mass: "kg",
  };

  /** No dimension has a measured range. */
  export const BANDS: Readonly<Record<never, IAutoMovieModelBand>> = {};

  /** One skillet layout for callers without a measured pan. */
  export const REFERENCE: Readonly<Record<PrimaryDimension, number>> = {
    diameter: 0.28, depth: 0.05, floorDiameter: 0.22, wallThickness: 0.003,
    handleLength: 0.19, handleRise: 0.035, handleWidth: 0.035, handleThickness: 0.016,
    mass: 1.1,
  };

  /** The short loop handle opposite the long handle. */
  export interface IHelperHandle { length: number; width: number; thickness: number }

  /** Compatibility create-style parameter type. */
  export interface IParams extends Record<PrimaryDimension, number> {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    helperHandle?: IHelperHandle;
    build?: Partial<IBuild>;
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Where the pan's handles are fixed. */
  export interface IBuild {
    tang: number;
    tangWidth: number;
    tangThickness: number;
    ends: { tang: number; tip: number };
    root: number;
    bracket: { from: number; to: number };
    bracketDepth: number;
    helper: number;
    hold?: number;
  }

  /** Stock places for pan handle fixtures. */
  export const BUILD: Readonly<IBuild> = {
    tang: 0.18, tangWidth: 0.6, tangThickness: 0.44,
    ends: { tang: 0.3, tip: 0.5 }, root: 0.6,
    bracket: { from: 0.35, to: 0.85 }, bracketDepth: 1.6, helper: 0.8,
  };

  /** Coloured parts of the pan. */
  export type Colored = "pan" | "handle" | "fitting";

  /** Default colours of each part. */
  export const COLORS: Readonly<Record<Colored, string>> = {
    pan: "#8a9096", handle: "#3a2a1e", fitting: "#5b5f63",
  };

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Sizes, helper handle, build, matter and mass of a skillet. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<PrimaryDimension, "mass">, PartMeasure>>> {
    readonly helperHandle?: Readonly<Record<keyof IHelperHandle, PartMeasure>>;
    readonly build?: Partial<IBuild>;
    readonly matter?: AutoMovieArchetypeMatter.Kind;
    readonly kg?: number;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Declare a skillet standing on its base with its long handle toward `+Z`. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareFryingPanPart(params, REFERENCE, BUILD, COLORS);
  }
}
