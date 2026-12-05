
import type {
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IOverheadHandGap } from "./IOverheadHandGap";
import type { IOverheadPath } from "./IOverheadPath";
import type { AdmitOverheadSpan } from "./AdmitOverheadSpan";
import type { IOverheadStops } from "./IOverheadStops";

/**
 * The fixed receiving geometry, ready before the loop is presented.
 */
export interface IOverheadPlacement {
  /**
   * The frame above the crown that determines the loop's presentation turn.
   */
  apex: IAutoMovieRigidTransform;

  /**
   * Complete the path from the presented loop and the chosen hands' gaps.
   */
  path: (start: IAutoMovieRigidTransform, handGap?: IOverheadHandGap) => IOverheadPath;

  /** Select and certify the stop keys of an independently driven loop. */
  stops: (
    start: IAutoMovieRigidTransform,
    handGap: IOverheadHandGap,
    admit: AdmitOverheadSpan,
  ) => IOverheadStops;
}
