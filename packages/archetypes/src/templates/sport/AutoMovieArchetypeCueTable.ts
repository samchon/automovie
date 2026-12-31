import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareCueTablePart } from "../../internal/templates/cue-table/declareCueTablePart";
import { AutoMovieArchetypeDraw } from "../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeMeasure } from "../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypeUnits } from "../../primitives/physics/AutoMovieArchetypeUnits";

const INCH: number = AutoMovieArchetypeUnits.INCH;
const CUE_TABLE_BALL: number = 2.25 * INCH;

const CUE_TABLE_WPA_SOURCE = {
  type: "web",
  title: "WPA Recommended Equipment Specifications",
  address: "https://wpapool.com/wp-content/uploads/2024/01/RECOMMENDED-EQUIPMENT-SPECIFICATIONS.pdf",
  reads: "a 9 ft table's playing surface 100 (+1/8) x 50 (+1/8) in (5); the bed 29 1/4 to 31 in above the floor (2); the cushion's nose 62 1/2 to 64 1/2% of the ball's diameter above the bed (7); rails 4 to 7 1/2 in wide with the cushions (6); a pocket's mouth from cushion to cushion 4 1/2 to 4 5/8 in at a corner and 5 to 5 1/8 in at a side (9); balls 2 1/4 (+0.005) in across (16)",
} as const;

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
  >>> = {
    width: AutoMovieArchetypeDraw.band("m", 50 * INCH, 50.125 * INCH, CUE_TABLE_WPA_SOURCE),
    length: AutoMovieArchetypeDraw.band("m", 100 * INCH, 100.125 * INCH, CUE_TABLE_WPA_SOURCE),
    height: AutoMovieArchetypeDraw.band("m", 29.25 * INCH, 31 * INCH, CUE_TABLE_WPA_SOURCE),
    nose: AutoMovieArchetypeDraw.band("", 0.625, 0.645, CUE_TABLE_WPA_SOURCE),
    ballDiameter: AutoMovieArchetypeDraw.band(
      "m",
      CUE_TABLE_BALL,
      AutoMovieArchetypeMeasure.sum([CUE_TABLE_BALL, AutoMovieArchetypeMeasure.product([0.005, INCH])]),
      CUE_TABLE_WPA_SOURCE,
    ),
    mouth: AutoMovieArchetypeDraw.band("m", 4.5 * INCH, 4.625 * INCH, CUE_TABLE_WPA_SOURCE),
    sideMouth: AutoMovieArchetypeDraw.band("m", 5 * INCH, 5.125 * INCH, CUE_TABLE_WPA_SOURCE),
    rail: AutoMovieArchetypeDraw.band("m", 4 * INCH, 7.5 * INCH, CUE_TABLE_WPA_SOURCE),
  };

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
