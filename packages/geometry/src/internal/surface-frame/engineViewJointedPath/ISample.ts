import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IAutoMovieLoftSectionFrame } from "../../../geometry/loft/IAutoMovieLoftSectionFrame";
import type { IAutoMovieViewJointedPath } from "../../../geometry/solid/IAutoMovieViewJointedPath";

/**
 * One value-only path walk; derivative vectors are allocated only by the
 * analytic jet query.
 */
export interface ISample {
  /**
   * Actual quadrature-origin frame value.
   */
  value: IAutoMovieLoftSectionFrame;

  /**
   * Analytic unit tangent at that station.
   */
  tangent: AutoMovieVector3Tuple;

  /**
   * Active nonzero turn, absent on a straight run or turn endpoint.
   */
  active: IAutoMovieViewJointedPath.ITurn | undefined;

  /**
   * Unit turn share when active, zero otherwise.
   */
  offset: number;
}
