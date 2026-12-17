import type {
  IAutoMovieArchetypeError,
  IAutoMovieGarmentCut,
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentFit,
  IAutoMovieGarmentSupport,
  IAutoMovieResult,
} from "@automovie/interface";

import { cutGarment } from "../internal/garment-cut/cutGarment";
import { wearGarment } from "../internal/garment-wear/wearGarment";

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

  /**
   * Sew a cut around a body or a stand and let it come to rest there, clear of
   * the skin and of itself.
   *
   * @returns The garment at rest, or every finding of the first stage that
   *   refuses it: the support, the starting places, then the rest pose.
   */
  export function wear(
    cut: IAutoMovieGarmentCut,
    support: IAutoMovieGarmentSupport,
  ): IAutoMovieResult<IAutoMovieGarmentFit, IAutoMovieArchetypeError, null> {
    return wearGarment(cut, support);
  }
}
