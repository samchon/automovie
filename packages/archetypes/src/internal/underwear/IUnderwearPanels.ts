import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeGarment } from "../../models/garment/AutoMovieArchetypeGarment";

export interface IUnderwearPanels extends AutoMovieArchetypeGarment.IPart {
  readonly pieces: readonly IAutoMovieGarmentDeclaration.IPiece[];
  readonly seams: IAutoMovieGarmentDeclaration["seams"];
}
