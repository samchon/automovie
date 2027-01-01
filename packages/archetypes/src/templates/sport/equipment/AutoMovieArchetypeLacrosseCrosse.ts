import { LACROSSE_CROSSE_SOURCE } from "../../../internal/templates/sport-equipment/LACROSSE_CROSSE_SOURCE";
import { LACROSSE_CROSSE_BANDS } from "../../../internal/templates/sport-equipment/LACROSSE_CROSSE_BANDS";
import type { IAutoMovieModelBand, IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartYield } from "@automovie/interface";

import { declareLacrosseCrossePart } from "../../../internal/templates/sport-equipment/declareLacrosseCrossePart";

/** A lacrosse stick or crosse with its netted head. */
export namespace AutoMovieArchetypeLacrosseCrosse {
  export type Affordance = "blade" | "grip" | "pocket" | "scoop" | `lace${number}`;
  export type Dimension =
    | "laces" | "length" | "head" | "width" | "depth" | "rim" | "string"
    | "pocketDepth" | "ballDiameter" | "meshFoot" | "mass"
    | "rimReach" | "stringRun" | "ballSeat";
  export type Colored = "mesh" | "shaft" | "rim";
  export const COLORS: Readonly<Record<Colored, string>> = { mesh: "#aeb2b0", shaft: "#28323d", rim: "#d2d2cb" };
  export const UNITS: Readonly<Record<Dimension, "m" | "kg" | "">> = {
    laces: "", length: "m", head: "m", width: "m", depth: "m", rim: "m", string: "m",
    pocketDepth: "m", ballDiameter: "m", meshFoot: "m", mass: "kg",
    rimReach: "m", stringRun: "m", ballSeat: "m",
  };
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> = {
    length: 1, head: 0.254, width: 0.15, depth: 0.025, rim: 0.007, string: 0.0015,
    pocketDepth: 0.045, ballDiameter: 0.0637, mass: 0.28, laces: 12,
  };
  const source = LACROSSE_CROSSE_SOURCE;
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>> = LACROSSE_CROSSE_BANDS;
  export interface IMesh {
    readonly fabric: Extract<IAutoMoviePartYield, { readonly type: "sheet" }>["fabric"];
    readonly source: Extract<IAutoMoviePartYield, { readonly type: "sheet" }>["source"];
  }
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "laces" | "mass" | "meshFoot" | "rimReach" | "stringRun" | "ballSeat"> | "massKg", IAutoMovieModelDeclaration.IExpression<string>>>> {
    readonly laces?: number;
    readonly mesh?: IMesh;
    readonly meshFoot?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareLacrosseCrossePart(params);
  }
}
