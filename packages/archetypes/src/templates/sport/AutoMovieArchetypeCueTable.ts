import { CUE_TABLE_BANDS } from "../../internal/templates/cue-table/CUE_TABLE_BANDS";
import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareCueTablePart } from "../../internal/templates/cue-table/declareCueTablePart";

/** A 9 ft pool table with six pockets. */
export namespace AutoMovieArchetypeCueTable {
  type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** The sizes without a rule, metres. */
  export type Shape = "bedDepth" | "pocket" | "bagWall" | "bagDepth";

  /** The dimensions: a shape, the playing sizes and the mass. */
  export type Dimension =
    | Shape
    | "width" | "length" | "height" | "nose" | "ballDiameter" | "rail"
    | "mouth" | "sideMouth" | "cut" | "mass";

  /** The colored parts. */
  export type Colored = "cabinet" | "bags" | "cloth" | "rails";

  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = {
    bedDepth: 0.09,
    pocket: 0.075,
    bagWall: 0.004,
    bagDepth: 0.16,
    mass: 300,
  } as const;

  /** Each cue table dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    width: "m", length: "m", height: "m", nose: "", ballDiameter: "m", rail: "m",
    mouth: "m", sideMouth: "m", bedDepth: "m", pocket: "m", bagWall: "m",
    bagDepth: "m", cut: "m", mass: "kg",
  };

  /** Default colors by part. */
  export const COLORS: Readonly<Record<Colored, string>> = {
    cabinet: "#28352b",
    bags: "#1b1512",
    cloth: "#3b6e3b",
    rails: "#5a3a22",
  };

  /** The band of each cue table dimension. */
  export const BANDS: Readonly<Partial<Record<
    Dimension,
    IAutoMovieModelBand<IAutoMovieModelDeclaration.IExpression<never>>
  >>> = CUE_TABLE_BANDS;

  /** A 9 ft pool table as one part, metres and kilograms. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "cut" | "mass">, Measure>>> {
    readonly massKg?: Measure;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Declare a six-pocket pool table as one part standing on the floor along Z. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareCueTablePart(params);
  }
}
