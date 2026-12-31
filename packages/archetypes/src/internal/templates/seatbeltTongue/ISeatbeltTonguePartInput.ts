import type { IAutoMovieModelDeclaration, IAutoMoviePartLeaf } from "@automovie/interface";

import type { SeatbeltTongueColored } from "./SeatbeltTongueColored";
import type { SeatbeltTongueDimension } from "./SeatbeltTongueDimension";

export interface ISeatbeltTonguePartInput
  extends Readonly<Partial<Record<SeatbeltTongueDimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
  readonly colors?: Readonly<Partial<Record<SeatbeltTongueColored, string>>>;
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}
