import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";
import { declareFootballFlagPart } from "../../../internal/templates/sport-equipment/declareFootballFlagPart";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
/** One flag of flag football, the strip that hangs from a player's belt. */
export namespace AutoMovieArchetypeFootballFlag {
  export type Affordance = "mount" | "grip" | "tip" | `fold${number}`;
  export type Size = "length" | "width" | "thickness";
  export type Dimension = Size | "fold" | "mass" | "lengths";
  const source = { type: "estimate" as const, reason: "flag football rule range" };
  export const BANDS: Readonly<Record<Size, import("@automovie/interface").IAutoMovieModelBand>> = {
    length: AutoMovieArchetypeDraw.band("m", 0.381, 0.4064, source),
    width: AutoMovieArchetypeDraw.band("m", 0.04572, 0.0508, source),
    thickness: AutoMovieArchetypeDraw.band("m", 0.000508, 0.00254, source),
  };
  export const COLORS: Readonly<Record<"flag", string>> = { flag: "#e8452c" };
  export const REFERENCE = { mass: 0.02 } as const;
  export interface IPartParams extends Readonly<Partial<Record<Size | "fold" | "massKg", IAutoMovieModelDeclaration.IExpression<string>>>> {
    readonly lengths?: number; readonly drawing?: IAutoMoviePartLeaf["drawing"]; readonly colors?: Readonly<Partial<Record<"flag", string>>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly { return declareFootballFlagPart(params); }
}

