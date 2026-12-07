import type {
  IAutoMovieRestFrame,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IReserve } from "./IReserve";

/**
 * The hand's admitted basis, read in the swing's frame, and its reserves.
 */
export interface IWrist {
  /**
   * The flexion axis.
   */
  flexion: IAutoMovieVector3;

  /**
   * The abduction axis.
   */
  abduction: IAutoMovieVector3;

  /**
   * The sign of the handed twist axis along the forearm's axis.
   */
  sigma: 1 | -1;

  /**
   * The hand's rest frame.
   */
  frame: IAutoMovieRestFrame | undefined;

  /**
   * The flexion's reserved interval, or null where it has no range.
   */
  flexionReserve: IReserve | null;

  /**
   * The abduction's reserved interval, or null where it has no range.
   */
  abductionReserve: IReserve | null;
}
