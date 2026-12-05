
import type {
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IOverheadHandGapSweeps } from "./IOverheadHandGapSweeps";

/**
 * The checked parts as measurements of a candidate rigid loop frame.
 */
export interface IOverheadHandGap {
  /**
   * Geometric gap of both grips to the partner's shoulders and chest.
   */
  shoulders: (frame: IAutoMovieRigidTransform) => number;

  /**
   * Sweeps are available when the loop declares its collision shapes.
   */
  sweeps?: IOverheadHandGapSweeps;
}
