import type {
  IAutoMovieArchetypeError,
  IAutoMovieGarmentCut,
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentFit,
  IAutoMovieGarmentStretchFit,
  IAutoMovieGarmentStretchSet,
  IAutoMovieGarmentSupport,
  IAutoMovieGarmentWearer,
  IAutoMovieResult,
} from "@automovie/interface";

import { cutGarment } from "../internal/garment-cut/cutGarment";
import { layerGarments } from "../internal/garment-layer/layerGarments";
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

  /**
   * Cut a set of stretch garments, put them on a neutral skin from the inside
   * out, clear of each other, and bind each to the skin, which it then follows
   * in every pose.
   *
   * @param wearer The neutral skin.
   * @returns The garments with their update for a posed skin, or every finding
   *   of the first stage that refuses the set: the cuts, colours and regions,
   *   then each garment at rest.
   */
  export function layer(
    wearer: IAutoMovieGarmentWearer,
    set: IAutoMovieGarmentStretchSet,
  ): IAutoMovieResult<IAutoMovieGarmentStretchFit, IAutoMovieArchetypeError, null> {
    return layerGarments(wearer, set);
  }
}
