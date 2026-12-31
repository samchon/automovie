import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSheet,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareClothPart } from "../../internal/templates/cloth/declareClothPart";

/** A towel or sheet lying flat, or a flag mounted on its staff. */
export namespace AutoMovieArchetypeCloth {
  /** The cloth models. */
  export type Model = "towel" | "sheet" | "flag";

  /** Every model. */
  export const MODELS: readonly Model[] = ["towel", "sheet", "flag"];

  /** The public affordances. */
  export type Affordance = "frontLeftCorner" | "frontRightCorner" | "backLeftCorner" | "backRightCorner" | "grip" | "hoist";

  /** The free dimensions, metres unless `arealMass` in kg/m². */
  export type Dimension = "width" | "length" | "thickness" | "arealMass" | "staffLength" | "staffDiameter" | "staffMass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    width: "m", length: "m", thickness: "m", arealMass: "kg/m2",
    staffLength: "m", staffDiameter: "m", staffMass: "kg",
  };

  /** What of a flag has a colour of its own. */
  export type Colored = "cloth" | "staff";

  /** Default flag colours. */
  export const COLORS: Readonly<Record<Colored, string>> = { cloth: "#b8322a", staff: "#8a6a45" };

  /** Compatibility create-style parameter type. */
  export type IParams = {
    location?: IAutoMovieCompilerLocation;
    id: string;
    width: number;
    length: number;
    thickness: number;
    arealMass: number;
    name?: string;
    sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;
  } & (
    | { model: "towel" | "sheet"; color?: string }
    | { model: "flag"; staffLength: number; staffDiameter: number; staffMass: number; colors?: Readonly<Partial<Record<Colored, string>>> }
  );

  /** No cloth has a sourced sampling range. */
  export const BANDS = { towel: {}, sheet: {}, flag: {} } as const;

  /** The names a caller may choose from. */
  export const CHOICES = { model: MODELS } as const;

  /** Reference specimen measurements for each model. */
  export const REFERENCE = {
    towel: { id: "towel", width: 0.7, length: 1.35, thickness: 0.0045, arealMass: 0.55 },
    sheet: { id: "sheet", width: 2.21, length: 2.515, thickness: 0.00035, arealMass: 0.13 },
    flag: {
      id: "flag", width: 0.755, length: 1.215, thickness: 0.00035, arealMass: 0.105,
      staffLength: 1.95, staffDiameter: 0.0275, staffMass: 0.695,
    },
  } as const;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Shared cloth dimensions. */
  export interface IClothPartBase
    extends Readonly<Partial<Record<"width" | "length" | "thickness" | "arealMass", PartMeasure>>> {
    readonly sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;
  }

  /** A towel or flat sheet as a composable part. */
  export interface ILooseClothPartParams extends IClothPartBase {
    readonly model?: "towel" | "sheet";
    readonly color?: string;
  }

  /** A flag mounted on its staff as a composable part. */
  export interface IFlagPartParams extends IClothPartBase {
    readonly model: "flag";
    readonly staffLength?: PartMeasure;
    readonly staffDiameter?: PartMeasure;
    readonly staffMass?: number;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** What a cloth or mounted flag is made of as a part. */
  export type IPartParams = ILooseClothPartParams | IFlagPartParams;

  /** Declare a towel, flat sheet or mounted flag as a composable part. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareClothPart(params, REFERENCE, COLORS);
  }
}
