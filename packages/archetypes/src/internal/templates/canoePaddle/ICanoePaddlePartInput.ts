import type { IAutoMovieModelDeclaration, IAutoMoviePartLeaf } from "@automovie/interface";

import type { CanoePaddleColored } from "./CanoePaddleColored";
import type { CanoePaddleDimension } from "./CanoePaddleDimension";
import type { ICanoePaddleBuild } from "./ICanoePaddleBuild";

export interface ICanoePaddlePartInput
  extends Readonly<Partial<Record<CanoePaddleDimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
  readonly build?: Readonly<Partial<ICanoePaddleBuild>>;
  readonly colors?: Readonly<Partial<Record<CanoePaddleColored, string>>>;
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}
