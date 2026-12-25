import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type {
  IAutoMovieConstructionSkinCut,
} from "../../geometry/construction/IAutoMovieConstructionSkinCut";
import type { IPreparedConstructionSkinCut } from "../construction-skin/IPreparedConstructionSkinCut";

/*
 * A child's rail: its one station, or the curve of its declared or derived cut
 * (`IAutoMovieConstructionSplit.ICut`, `ICompose`).
 */
export interface IConstructionSplitRealizeRail {
  /*
   * The one station, or with a cut the middle of the stations it spans, mm.
   */
  station: number;

  /*
   * The rail's station at a child phase, mm.
   */
  at(psi: number): IAutoMovieResult<number, IAutoMovieGeometryError, null>;

  /*
   * The cut, when the rail is a curve.
   */
  cut?: IAutoMovieConstructionSkinCut.ICut;

  /*
   * Lower-order readers for `cut`, when constructed internally without hidden caches.
   */
  preparedCut?: IPreparedConstructionSkinCut;
}
