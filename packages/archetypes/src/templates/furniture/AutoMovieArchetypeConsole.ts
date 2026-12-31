import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareConsolePart } from "../../internal/templates/console/declareConsolePart";

/** A control console: a work surface before a hollow equipment bay. */
export namespace AutoMovieArchetypeConsole {
  export type Affordance = "top" | "edge";
  export type Dimension = "width" | "height" | "depth" | "reach" | "slab" | "panel" | "sheet" | "mass";
  export type Colored = "surface" | "panels" | "bay";
  export type Size = "48in" | "60in" | "72in" | "specimen";
  export interface IPartParams {
    readonly size?: Exclude<Size, "specimen">;
    readonly width?: IAutoMovieModelDeclaration.IBind<number, string>;
    readonly height?: IAutoMovieModelDeclaration.IBind<number, string>;
    readonly depth?: IAutoMovieModelDeclaration.IBind<number, string>;
    readonly reach?: IAutoMovieModelDeclaration.IBind<number, string>;
    readonly slab?: IAutoMovieModelDeclaration.IBind<number, string>;
    readonly panel?: IAutoMovieModelDeclaration.IBind<number, string>;
    readonly sheet?: IAutoMovieModelDeclaration.IBind<number, string>;
    readonly mass?: number;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }
  export interface IParams extends Record<string, unknown> {
    readonly mass: number;
    readonly detail?: "low" | "high";
  }
  export const COLORS: Readonly<Record<Colored, string>> = { surface: "#8a6a4a", panels: "#8a6a4a", bay: "#7f858a" };
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    width: "m", height: "m", depth: "m", reach: "m", slab: "m", panel: "m", sheet: "m", mass: "kg",
  };
  export const SIZES: Readonly<Record<Exclude<Size, "specimen">, Readonly<Partial<Record<Dimension, number>>>>> = {
    "48in": { width: 48 * 0.0254 }, "60in": { width: 60 * 0.0254 }, "72in": { width: 72 * 0.0254 },
  };
  export const CHOICES = { size: ["48in", "60in", "72in"] as const };
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> = {
    height: 29 * 0.0254, depth: 34.625 * 0.0254, reach: 20 * 0.0254, slab: 1.125 * 0.0254,
    panel: 0.03, sheet: 0.0015, mass: 85,
  };

  /** Declare a console as a part whose sites and ports carry the names of {@link Affordance}. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareConsolePart(params);
  }
}
