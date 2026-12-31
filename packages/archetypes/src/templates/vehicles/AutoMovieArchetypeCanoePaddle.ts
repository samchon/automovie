import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { CANOE_PADDLE_BANDS } from "../../internal/templates/canoePaddle/CANOE_PADDLE_BANDS";
import { CANOE_PADDLE_BUILD } from "../../internal/templates/canoePaddle/CANOE_PADDLE_BUILD";
import { CANOE_PADDLE_COLORS } from "../../internal/templates/canoePaddle/CANOE_PADDLE_COLORS";
import { CANOE_PADDLE_REFERENCE } from "../../internal/templates/canoePaddle/CANOE_PADDLE_REFERENCE";
import { CANOE_PADDLE_UNITS } from "../../internal/templates/canoePaddle/CANOE_PADDLE_UNITS";
import type { CanoePaddleColored } from "../../internal/templates/canoePaddle/CanoePaddleColored";
import type { CanoePaddleDimension } from "../../internal/templates/canoePaddle/CanoePaddleDimension";
import type { ICanoePaddleBuild } from "../../internal/templates/canoePaddle/ICanoePaddleBuild";
import { declareCanoePaddlePart } from "../../internal/templates/canoePaddle/declareCanoePaddlePart";

/** A wooden canoe paddle with one blade and a transverse T grip. */
export namespace AutoMovieArchetypeCanoePaddle {
  export type Affordance = "shaft" | "shaftGrip" | "grip" | "tip";
  export type Dimension = CanoePaddleDimension;
  export type Colored = CanoePaddleColored;
  export type IBuild = ICanoePaddleBuild;

  export const COLORS: Readonly<Record<Colored, string>> = CANOE_PADDLE_COLORS;
  export const BUILD: Readonly<IBuild> = CANOE_PADDLE_BUILD;
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> = CANOE_PADDLE_REFERENCE;
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = CANOE_PADDLE_UNITS;
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>> = CANOE_PADDLE_BANDS;

  export interface IPartParams
    extends Readonly<Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
    readonly build?: Readonly<Partial<IBuild>>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /** The canoe paddle as a part, whose port `base` is the middle of its length. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareCanoePaddlePart(params);
  }
}
