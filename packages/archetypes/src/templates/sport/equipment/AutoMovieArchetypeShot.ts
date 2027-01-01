import { SHOT_BANDS } from "../../../internal/templates/sport-equipment/SHOT_BANDS";
import type { IAutoMovieModelBand, IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { declareShotPart } from "../../../internal/templates/sport-equipment/declareShotPart";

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

  export const BANDS: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>> = SHOT_BANDS;

  export interface IPartParams {
    readonly kind?: Kind;
    readonly diameter?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly massKg?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly material?: string;
    readonly color?: string;
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareShotPart(params);
  }

  export const CHOICES = { kind: ["men", "women"] as const } as const;
}
