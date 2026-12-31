import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import type { IKayakPaddleBuild } from "../../internal/templates/kayakPaddle/IKayakPaddleBuild";
import { KAYAK_PADDLE_BANDS } from "../../internal/templates/kayakPaddle/KAYAK_PADDLE_BANDS";
import { KAYAK_PADDLE_BUILD } from "../../internal/templates/kayakPaddle/KAYAK_PADDLE_BUILD";
import { KAYAK_PADDLE_COLORS } from "../../internal/templates/kayakPaddle/KAYAK_PADDLE_COLORS";
import { KAYAK_PADDLE_REFERENCE } from "../../internal/templates/kayakPaddle/KAYAK_PADDLE_REFERENCE";
import { KAYAK_PADDLE_UNITS } from "../../internal/templates/kayakPaddle/KAYAK_PADDLE_UNITS";
import type { KayakPaddleColored } from "../../internal/templates/kayakPaddle/KayakPaddleColored";
import type { KayakPaddleDimension } from "../../internal/templates/kayakPaddle/KayakPaddleDimension";
import { declareKayakPaddlePart } from "../../internal/templates/kayakPaddle/declareKayakPaddlePart";

/** A straight kayak paddle with a blade at either end and a feathering half. */
export namespace AutoMovieArchetypeKayakPaddle {
  export type Affordance =
    | "leftShaftGrip" | "rightShaftGrip" | "leftGrip" | "rightGrip"
    | "leftTip" | "rightTip" | "feather";
  export type Dimension = KayakPaddleDimension;
  export type Colored = KayakPaddleColored;
  export type IBuild = IKayakPaddleBuild;

  export const COLORS: Readonly<Record<Colored, string>> = KAYAK_PADDLE_COLORS;
  export const BUILD: Readonly<IBuild> = KAYAK_PADDLE_BUILD;
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> = KAYAK_PADDLE_REFERENCE;
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = KAYAK_PADDLE_UNITS;
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>> = KAYAK_PADDLE_BANDS;

  export interface IPartParams
    extends Readonly<Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
    readonly build?: Readonly<Partial<IBuild>>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * The paddle as a part, whose port `base` is the middle of its left half's sleeve
   * and whose control `feather` turns the right half.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareKayakPaddlePart(params);
  }
}
