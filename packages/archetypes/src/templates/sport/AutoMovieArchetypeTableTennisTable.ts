import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareTableTennisTablePart } from "../../internal/templates/table-tennis-table/declareTableTennisTablePart";

/** A table tennis table with its net. */
export namespace AutoMovieArchetypeTableTennisTable {
  type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** The table's free sizes, metres unless stated. */
  export type Shape =
    | "length" | "width" | "height" | "net" | "overhang" | "netThickness"
    | "netBand" | "netMesh" | "twine" | "netDensity" | "post" | "clamp"
    | "clampWidth" | "clampThickness" | "top" | "leg" | "inset";

  /** The dimensions: a shape and the table's mass in kilograms. */
  export type Dimension = Shape | "mass";

  /** Each table tennis table dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    length: "m", width: "m", height: "m", net: "m", overhang: "m", netThickness: "m",
    netBand: "m", netMesh: "m", twine: "m", netDensity: "", post: "m", clamp: "m",
    clampWidth: "m", clampThickness: "m", top: "m", leg: "m", inset: "m", mass: "kg",
  };

  /** Reference measurements in metres, ratios and kilograms. */
  export const REFERENCE = {
    length: 2.74, width: 1.525, height: 0.76, net: 0.1525, overhang: 0.1525,
    netThickness: 0.004, netBand: 0.012, netMesh: 0.0115, twine: 0.0006,
    netDensity: 0.07, post: 0.008, clamp: 0.06, clampWidth: 0.04,
    clampThickness: 0.006, top: 0.025, leg: 0.05, inset: 0.1, mass: 130,
  } as const;

  /** A table tennis table as one part, metres and kilograms. */
  export interface IPartParams extends Readonly<Partial<Record<Shape, Measure>>> {
    readonly massKg?: Measure;
    readonly colors?: Readonly<Partial<Record<"top" | "net" | "band" | "stand", string>>>;
  }

  /** Declare a regulation table tennis table as one part. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareTableTennisTablePart(params);
  }
}
