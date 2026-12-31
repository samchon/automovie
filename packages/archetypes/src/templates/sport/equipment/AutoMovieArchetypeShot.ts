import type { IAutoMovieModelBand, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { declareShotPart } from "../../../internal/templates/sport-equipment/declareShotPart";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";

/** Declares a shot for competition. */
export namespace AutoMovieArchetypeShot {
  export type Kind = "men" | "women";
  export type Affordance = "grip";
  export type Dimension = "diameter" | "mass";

  /** What a shot weighs where the author states nothing. */
  export const REFERENCE: Readonly<Record<Kind, Readonly<Record<"mass", number>>>> = {
    men: { mass: 7.26 },
    women: { mass: 4 },
  };

  export type Colored = "shot";
  export const COLORS: Readonly<Record<Colored, string>> = { shot: "#4a4d52" };

  export const UNITS: Readonly<Record<Dimension, "m" | "kg">> = { diameter: "m", mass: "kg" };

  const SOURCE = { type: "web" as const, title: "World Athletics Competition and Technical Rules, 2020 edition", address: "https://athletics.lv/file/download/61151", reads: "Technical Rule 33.5, the shot" } as const;
  export const BANDS: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>> = {
    men: { diameter: AutoMovieArchetypeDraw.band("m", 0.11, 0.13, SOURCE) },
    women: { diameter: AutoMovieArchetypeDraw.band("m", 0.095, 0.11, SOURCE) },
  };

  export interface IPartParams {
    readonly kind?: Kind;
    readonly diameter?: import("@automovie/interface").IAutoMovieModelDeclaration.IExpression<string>;
    readonly massKg?: import("@automovie/interface").IAutoMovieModelDeclaration.IExpression<string>;
    readonly material?: string;
    readonly color?: string;
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareShotPart(params);
  }

  export const CHOICES = { kind: ["men", "women"] as const } as const;
}


