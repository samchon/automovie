import type { AutoMovieArchetypeGarmentPiece } from "../../../../../primitives/garment/AutoMovieArchetypeGarmentPiece";
import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";


export interface IUnderwearPanels extends AutoMovieArchetypeGarmentPiece.IPart {
  readonly pieces: readonly IAutoMovieGarmentDeclaration.IPiece[];
  readonly seams: IAutoMovieGarmentDeclaration["seams"];
}
