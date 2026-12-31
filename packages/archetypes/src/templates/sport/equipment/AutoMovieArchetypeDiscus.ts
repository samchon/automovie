import type { IAutoMovieModelBand, IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { declareDiscusPart } from "../../../internal/templates/sport-equipment/declareDiscusPart";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";

/** Declares a discus for competition. */
export namespace AutoMovieArchetypeDiscus {
  export type Kind = "men" | "women";
  export type Affordance = "grip" | "edge";
  export type Dimension = Shape | "diameter" | "thickness" | "flat" | "rim";
  export type Shape = "mass" | "hook" | "rimDensity";
  export const REFERENCE: Readonly<Record<Kind, Readonly<Record<Shape, number>>>> = {
    men: { mass: 2, hook: 0.09, rimDensity: 3 },
    women: { mass: 1, hook: 0.09, rimDensity: 3 },
  };
  export type Colored = "disc" | "rim";
  export const COLORS: Readonly<Record<Colored, string>> = { disc: "#8a8d91", rim: "#c3c7cc" };
  export const UNITS: Readonly<Record<Dimension, "m" | "kg" | "">> = {
    diameter: "m", thickness: "m", flat: "m", rim: "m", hook: "m", rimDensity: "", mass: "kg",
  };
  const source = { type: "web" as const, title: "World Athletics Competition and Technical Rules, 2020 edition", address: "https://athletics.lv/file/download/61151", reads: "Technical Rule 34.1 and 34.2, the discus" } as const;
  const shared = {
    flat: AutoMovieArchetypeDraw.band("m", 0.05, 0.057, source),
    rim: AutoMovieArchetypeDraw.band("m", 0.012, 0.013, source),
  };
  export const BANDS: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>> = {
    men: { ...shared, diameter: AutoMovieArchetypeDraw.band("m", 0.219, 0.221, source), thickness: AutoMovieArchetypeDraw.band("m", 0.044, 0.046, source) },
    women: { ...shared, diameter: AutoMovieArchetypeDraw.band("m", 0.18, 0.182, source), thickness: AutoMovieArchetypeDraw.band("m", 0.037, 0.039, source) },
  };
  export interface IPartParams extends Readonly<Partial<Record<"diameter" | "thickness" | "flat" | "rim" | "hook" | "rimDensity" | "massKg", IAutoMovieModelDeclaration.IExpression<string>>>> {
    readonly kind?: Kind;
    readonly material?: string;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareDiscusPart(params);
  }
  export const CHOICES = { kind: ["men", "women"] as const } as const;
}

