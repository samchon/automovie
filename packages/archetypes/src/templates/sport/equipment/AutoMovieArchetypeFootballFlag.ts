import { FOOTBALL_FLAG_BANDS } from "../../../internal/templates/sport-equipment/FOOTBALL_FLAG_BANDS";
import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";
import { declareFootballFlagPart } from "../../../internal/templates/sport-equipment/declareFootballFlagPart";

/** One flag of flag football, the strip that hangs from a player's belt. */
export namespace AutoMovieArchetypeFootballFlag {
  export type Affordance = "mount" | "grip" | "tip" | `fold${number}`;
  export type Size = "length" | "width" | "thickness";
  export type Dimension = Size | "fold" | "mass" | "lengths";

  export const BANDS: Readonly<Record<Size, import("@automovie/interface").IAutoMovieModelBand>> = FOOTBALL_FLAG_BANDS;
  export const COLORS: Readonly<Record<"flag", string>> = { flag: "#e8452c" };
  export const REFERENCE = { mass: 0.02 } as const;
  export interface IPartParams extends Readonly<Partial<Record<Size | "fold" | "massKg", IAutoMovieModelDeclaration.IExpression<string>>>> {
    readonly lengths?: number; readonly drawing?: IAutoMoviePartLeaf["drawing"]; readonly colors?: Readonly<Partial<Record<"flag", string>>>;
  }
  export function part(params?: IPartParams): IAutoMoviePartAssembly { return declareFootballFlagPart(params); }
}
