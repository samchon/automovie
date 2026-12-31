import type { IAutoMovieModelDeclaration, IAutoMoviePartLeaf } from "@automovie/interface";

import type { DeckColored } from "./DeckColored";
import type { DeckDrawnDimension } from "./DeckDrawnDimension";

export interface IDeckPartInput extends Readonly<Partial<Record<DeckDrawnDimension, number>>> {
  readonly length?: number;
  readonly beam?: IAutoMovieModelDeclaration.IBind<number, string>;
  readonly plate?: IAutoMovieModelDeclaration.IBind<number, string>;
  readonly guard?: "iso5480" | "specimen";
  readonly colors?: Readonly<Partial<Record<DeckColored, string>>>;
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}
