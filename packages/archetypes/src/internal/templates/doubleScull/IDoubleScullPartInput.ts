import type { IAutoMovieModelDeclaration, IAutoMoviePartLeaf } from "@automovie/interface";

import type { DoubleScullColored } from "./DoubleScullColored";
import type { DoubleScullDimension } from "./DoubleScullDimension";
import type { IDoubleScullBuild } from "./IDoubleScullBuild";

export interface IDoubleScullPartInput
  extends Readonly<Partial<Record<DoubleScullDimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
  readonly build?: Readonly<Partial<IDoubleScullBuild>>;
  readonly colors?: Readonly<Partial<Record<DoubleScullColored, string>>>;
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}
