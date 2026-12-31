import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declarePracticeBatonPart } from "../../../internal/templates/weapons/declarePracticeBatonPart";

/** A practice baton for training strikes. */
export namespace AutoMovieArchetypePracticeBaton {
  export type Shape = "diameter" | "hold" | "sweet";
  export type Followed = "gripLength";
  export type Dimension = Shape | Followed | "length" | "mass";
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    diameter: "m", hold: "m", sweet: "m", gripLength: "m", length: "m", mass: "kg",
  };
  export const REFERENCE: Readonly<Record<Shape | "mass", number>> = {
    diameter: 1.25 * 0.0254, hold: 0.08, sweet: 0.14, mass: 0.45,
  };
  export type Affordance = "grip" | "face";
  export type Model = "mp24" | "mp26";
  export const MODELS = { mp24: { length: 24 * 0.0254, mass: 0.45 }, mp26: { length: 26 * 0.0254 } } as const;
  export type IParams = Readonly<Partial<Record<Dimension, number>>> & { readonly model?: Model; readonly id?: string };
  export type Colored = "shaft";
  export const COLORS: Readonly<Record<Colored, string>> = { shaft: "#2c2f33" };
  export const CHOICES = { model: ["mp24", "mp26"] as const } as const;
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;
  export interface IPartParams {
    readonly model?: Model;
    readonly length?: PartMeasure;
    readonly diameter?: PartMeasure;
    readonly hold?: PartMeasure;
    readonly sweet?: PartMeasure;
    readonly kg?: PartMeasure;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Declare a practice baton standing on its butt with grip and face places. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declarePracticeBatonPart(params);
  }
}
