import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSkinInstance,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanAnatomicalRow } from "./IHumanAnatomicalRow";

/** Prepared skin and only the correspondences that a consumer requested. */
export interface IHumanAnatomicalSkin {
  readonly skin: IAutoMovieHumanPreparedSkin;
  readonly rows: readonly IHumanAnatomicalRow[];
  /** Copy a posed position in figure metres before the next instance edit. */
  readonly position: (
    instance: IAutoMovieHumanSkinInstance,
    index: number,
  ) => IAutoMovieResult<AutoMovieVector3Tuple, IAutoMovieGeometryError, null>;
}
