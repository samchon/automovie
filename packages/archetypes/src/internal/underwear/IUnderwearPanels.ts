import type { IAutoMovieGarmentDeclaration as D } from "@automovie/interface";

import type { AutoMovieArchetypeGarment as G } from "../../models/garment/AutoMovieArchetypeGarment";

export interface IUnderwearPanels extends G.IPart {
  readonly pieces: readonly D.IPiece[];
  readonly seams: D["seams"];
}
