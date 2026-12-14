import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IEquineStanceRowsState } from "../equine-footing/IEquineStanceRowsState";
import { movedEquineStanceSupport } from "../equine-footing/movedEquineStanceSupport";

/**
 * A stance moved by a level translation.
 */
export function shiftEquineAirsState(
  state: IEquineStanceRowsState,
  by: IAutoMovieVector3,
): IEquineStanceRowsState {
  return {
    trunk: movedEquineStanceSupport(state.trunk, by),
    anchors: {
      leftFore: AutoMovieCoreVector3.add(state.anchors.leftFore, by),
      rightFore: AutoMovieCoreVector3.add(state.anchors.rightFore, by),
      leftHind: AutoMovieCoreVector3.add(state.anchors.leftHind, by),
      rightHind: AutoMovieCoreVector3.add(state.anchors.rightHind, by),
    },
  };
}
