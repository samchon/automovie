import type { IAutoMovieModelBand, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareJavelinPart } from "../../../internal/templates/sport-equipment/declareJavelinPart";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";

/** Declares a javelin for competition. */
export namespace AutoMovieArchetypeJavelin {
  export type Kind = "men" | "women";
  export type Affordance = "grip" | "tip";
  export type Dimension = Shape | "length" | "diameter" | "balance";
  export type Shape = "mass" | "cordWidth" | "headLength" | "tip" | "nose" | "headEnd" | "front" | "rear" | "tail" | "end";
  export const REFERENCE = {
    men: { mass: 0.8, cordWidth: 0.155, headLength: 0.29, tip: 0.003, nose: 0.7, headEnd: 0.79, front: 0.89, rear: 0.93, tail: 0.5, end: 0.006, cordThickness: 0.003 },
    women: { mass: 0.6, cordWidth: 0.145, headLength: 0.29, tip: 0.003, nose: 0.7, headEnd: 0.79, front: 0.89, rear: 0.93, tail: 0.5, end: 0.006, cordThickness: 0.003 },
  } as const;
  export type Colored = "head" | "shaft" | "cord";
  export const COLORS: Readonly<Record<Colored, string>> = { head: "#8d9197", shaft: "#c9ccd1", cord: "#2c2f33" };
  export const UNITS: Readonly<Record<Dimension, "m" | "kg" | "">> = {
    length: "m", diameter: "m", balance: "m", cordWidth: "m", headLength: "m", tip: "m", nose: "", headEnd: "", front: "", rear: "", tail: "", end: "m", mass: "kg",
  };
  const source = { type: "web" as const, title: "World Athletics Competition and Technical Rules, 2020 edition", address: "https://athletics.lv/file/download/61151", reads: "Technical Rule 38.7 to 38.13, the javelin" } as const;
  export const BANDS: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>> = {
    men: {
      length: AutoMovieArchetypeDraw.band("m", 2.6, 2.7, source),
      diameter: AutoMovieArchetypeDraw.band("m", 0.025, 0.03, source),
      balance: AutoMovieArchetypeDraw.band("m", 0.9, 1.06, source),
    },
    women: {
      length: AutoMovieArchetypeDraw.band("m", 2.2, 2.3, source),
      diameter: AutoMovieArchetypeDraw.band("m", 0.02, 0.025, source),
      balance: AutoMovieArchetypeDraw.band("m", 0.8, 0.92, source),
    },
  };
  export interface IPartParams extends Readonly<Partial<Record<Exclude<Dimension, "mass"> | "massKg", IAutoMovieModelDeclaration.IExpression<string>>>> {
    readonly kind?: Kind;
    readonly cordThickness?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly material?: string;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareJavelinPart(params);
  }
  export const CHOICES = { kind: ["men", "women"] as const } as const;
}

