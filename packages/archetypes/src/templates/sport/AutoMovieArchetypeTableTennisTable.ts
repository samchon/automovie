import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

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
