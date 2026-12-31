import type { IAutoMovieModelDeclaration, IAutoMoviePartLeaf } from "@automovie/interface";

import type { IKayakBuild } from "./IKayakBuild";
import type { KayakColored } from "./KayakColored";
import type { KayakDimension } from "./KayakDimension";

export interface IKayakPartInput
  extends Readonly<Partial<Record<KayakDimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
  readonly build?: Readonly<Partial<IKayakBuild>>;
  readonly colors?: Readonly<Partial<Record<KayakColored, string>>>;
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}
