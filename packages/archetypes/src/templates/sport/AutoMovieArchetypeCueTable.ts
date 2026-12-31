import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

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
