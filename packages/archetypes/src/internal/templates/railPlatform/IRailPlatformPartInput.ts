import type { IAutoMovieModelDeclaration, IAutoMoviePartLeaf } from "@automovie/interface";

import type { RailPlatformColored } from "./RailPlatformColored";
import type { RailPlatformDimension } from "./RailPlatformDimension";

export interface IRailPlatformPartInput
  extends Readonly<Partial<Record<RailPlatformDimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
  readonly colors?: Readonly<Partial<Record<RailPlatformColored, string>>>;
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}
