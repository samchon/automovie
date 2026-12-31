import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";
import { declareLacrosseCrossePart } from "../../../internal/templates/sport-equipment/declareLacrosseCrossePart";
/** A lacrosse stick or crosse with its netted head. */
export namespace AutoMovieArchetypeLacrosseCrosse {
  export type Affordance = "blade" | "grip" | "pocket" | "scoop" | `lace${number}`;
  export type Dimension = "laces" | "length" | "head" | "width" | "depth" | "rim" | "string" | "pocketDepth" | "ballDiameter" | "meshFoot" | "mass" | "rimReach" | "stringRun" | "ballSeat";
  export type Colored = "mesh" | "shaft" | "rim";
  export const COLORS: Readonly<Record<Colored, string>> = { mesh: "#aeb2b0", shaft: "#28323d", rim: "#d2d2cb" };
  export const UNITS: Readonly<Record<Dimension, "m" | "kg" | "">> = { laces: "", length: "m", head: "m", width: "m", depth: "m", rim: "m", string: "m", pocketDepth: "m", ballDiameter: "m", meshFoot: "m", mass: "kg", rimReach: "m", stringRun: "m", ballSeat: "m" };
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> = { length: 1.05, head: 0.25, width: 0.2, depth: 0.025, rim: 0.01, pocketDepth: 0.08, ballDiameter: 0.063, mass: 0.28, laces: 12 };
  export const BANDS: Readonly<Partial<Record<Dimension, import("@automovie/interface").IAutoMovieModelBand>>> = {};
  export interface IPartParams extends Readonly<Partial<Record<Exclude<Dimension, "laces" | "mass" | "meshFoot" | "rimReach" | "stringRun" | "ballSeat"> | "massKg", IAutoMovieModelDeclaration.IExpression<string>>>> {
    readonly laces?: number; readonly mesh?: unknown; readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly { return declareLacrosseCrossePart(params); }
}
