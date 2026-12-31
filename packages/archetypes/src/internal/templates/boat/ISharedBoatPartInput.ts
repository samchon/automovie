import type { IAutoMovieModelDeclaration, IAutoMoviePartLeaf } from "@automovie/interface";

import type { BoatColored } from "./BoatColored";
import type { BoatPartDimension } from "./BoatPartDimension";

export interface ISharedBoatPartInput
  extends Readonly<Partial<Record<BoatPartDimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
  readonly measurements?: {
    readonly whitehall17?: { readonly draft?: number };
  };
  readonly colors?: Readonly<Partial<Record<BoatColored, string>>>;
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}
