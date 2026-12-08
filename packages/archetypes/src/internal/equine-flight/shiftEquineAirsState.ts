import { AutoMovieEngineVector3 } from "@automovie/engine";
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
      leftFore: AutoMovieEngineVector3.add(state.anchors.leftFore, by),
      rightFore: AutoMovieEngineVector3.add(state.anchors.rightFore, by),
      leftHind: AutoMovieEngineVector3.add(state.anchors.leftHind, by),
      rightHind: AutoMovieEngineVector3.add(state.anchors.rightHind, by),
    },
  };
}
