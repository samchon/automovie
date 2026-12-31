import type { IAutoMovieModelDeclaration, IAutoMoviePartLeaf } from "@automovie/interface";

import type { IOarBuild } from "./IOarBuild";
import type { OarColored } from "./OarColored";
import type { OarDimension } from "./OarDimension";

export interface IOarPartInput
  extends Readonly<Partial<Record<OarDimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
  readonly build?: Readonly<Partial<IOarBuild>>;
  readonly colors?: Readonly<Partial<Record<OarColored, string>>>;
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}
