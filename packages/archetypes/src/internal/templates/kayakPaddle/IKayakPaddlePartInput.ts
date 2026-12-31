import type { IAutoMovieModelDeclaration, IAutoMoviePartLeaf } from "@automovie/interface";

import type { IKayakPaddleBuild } from "./IKayakPaddleBuild";
import type { KayakPaddleColored } from "./KayakPaddleColored";
import type { KayakPaddleDimension } from "./KayakPaddleDimension";

export interface IKayakPaddlePartInput
  extends Readonly<Partial<Record<KayakPaddleDimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
  readonly build?: Readonly<Partial<IKayakPaddleBuild>>;
  readonly colors?: Readonly<Partial<Record<KayakPaddleColored, string>>>;
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}
