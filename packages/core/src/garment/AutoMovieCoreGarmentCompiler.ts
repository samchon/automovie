import type {
  IAutoMovieArchetypeError,
  IAutoMovieGarmentCut,
  IAutoMovieGarmentDeclaration,
  IAutoMovieResult,
} from "@automovie/interface";

import { cutGarment } from "../internal/garment-cut/cutGarment";

/** Builds garments from plain declarations, in metres. */
export namespace AutoMovieCoreGarmentCompiler {
  /**
   * Cut a garment without reading any wearer: solve the stated lengths, sample
   * the runs, offset the cut lines and sew the pieces.
   *
   * @returns The cut, or every finding of the first stage that refuses it:
   *   names and figures, solved lengths, outlines, then seams and openings.
   */
  export function cut(
    declaration: IAutoMovieGarmentDeclaration,
  ): IAutoMovieResult<IAutoMovieGarmentCut, IAutoMovieArchetypeError, null> {
    return cutGarment(declaration);
  }
}
