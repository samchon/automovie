import type { IAutoMovieModelDeclaration, IAutoMovieModelYieldSqueeze, IAutoMoviePartAssembly } from "@automovie/interface";
import { declareLandingMatPart } from "../../../internal/templates/sport-equipment/declareLandingMatPart";

/** The thick foam mat a high jumper or a pole vaulter lands on. */
export namespace AutoMovieArchetypeLandingMat {
  export type Kind = "highJump" | "poleVault";
  export type Affordance = "top";
  export type Dimension = "length" | "width" | "height" | "padLength" | "boxGap" | "mass";
  export const UNITS: Readonly<Record<Dimension, "m" | "kg">> = { length: "m", width: "m", height: "m", padLength: "m", boxGap: "m", mass: "kg" };
  export const PADS: Readonly<Partial<Record<Dimension, number>>> = { padLength: 1, boxGap: 0.3 };
  export const REFERENCE: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, number>>>>> = {
    highJump: { length: 5, width: 3, height: 0.7, mass: 450 },
    poleVault: { length: 5, width: 4, height: 0.8, mass: 450 },
  };
  export const COLOR = "#2f5d9e";
  export const CHOICES = { kind: ["highJump", "poleVault"] as const } as const;
  export interface IPartParams extends Readonly<Partial<Record<Exclude<Dimension, "mass"> | "massKg", IAutoMovieModelDeclaration.IExpression<string>>>> {
    readonly kind?: Kind; readonly frontPads?: boolean; readonly foam?: Omit<IAutoMovieModelYieldSqueeze, "type">; readonly color?: string;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly { return declareLandingMatPart(params); }
}
