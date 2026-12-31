import type { IAutoMovieModelDeclaration, IAutoMoviePartLeaf } from "@automovie/interface";

import type { CableCarColored } from "./CableCarColored";
import type { CableCarDimension } from "./CableCarDimension";
import type { ICableCarBuild } from "./ICableCarBuild";

export interface ICableCarPartInput
  extends Readonly<Partial<Record<CableCarDimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
  readonly build?: Readonly<Partial<ICableCarBuild>>;
  readonly colors?: Readonly<Partial<Record<CableCarColored, string>>>;
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}
