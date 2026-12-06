import type { IAutoMoviePhysicalSegmentState } from "@automovie/interface";

/** Copy a segment state into fresh nested output that shares no object. */
export function copyPhysicalSegmentState(
  state: IAutoMoviePhysicalSegmentState,
): IAutoMoviePhysicalSegmentState {
  return {
    position: { ...state.position },
    rotation: { ...state.rotation },
    velocity: { ...state.velocity },
    angularVelocity: { ...state.angularVelocity },
  };
}
