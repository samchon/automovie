import {
  type IAutoMovieFog,
  type IAutoMovieRoomVisibility,
  type IAutoMovieRoomVisibilityQuery,
} from "@automovie/interface";

import { roomVisibility as roomVisibilityInternal } from "../internal/scene-visibility/roomVisibility";
import { sceneFogTransmittance as sceneFogTransmittanceInternal } from "../internal/scene-visibility/sceneFogTransmittance";

/** Scene visibility and atmosphere queries. */
export namespace AutoMovieEngineScene {
  /**
   * Decide which logical spaces a camera cannot see.
   *
   * Conservative cell-and-portal culling. Spaces are joined by an opening in a
   * shared boundary, by a connector at every space it stops at, and through the
   * exterior from any space whose envelope has an opening. A boundary opening
   * is a portal even when a door leaf fills it. A space is hidden only when no
   * chain reaches it from the camera's space. Containment is read over leaf
   * spaces; containers above the camera's room are always kept.
   *
   * Nothing is hidden when:
   *
   * - the camera is outside every leaf space;
   * - the camera lies in more than one leaf space;
   * - some leaf space declares no cells. The camera's own room is still
   *   reported when settled, but the camera is never called exterior.
   */
  export function autoMovieRoomVisibility(
    props: IAutoMovieRoomVisibilityQuery,
  ): IAutoMovieRoomVisibility {
    return roomVisibilityInternal(props);
  }

  /**
   * FogExp2 transmittance at a camera depth in metres.
   *
   * T is `exp(-(density * depth)^2)`. Consumers blend the subject by T and the
   * fog colour by `1 - T`, as the viewer fog does. Depth is camera-forward
   * distance, and the law is even in depth. The result predicts the shader law,
   * not GPU pixels. Absent fog returns one.
   */
  export function sceneFogTransmittance(
    fog: IAutoMovieFog | null | undefined,
    depthMeters: number,
  ): number {
    return sceneFogTransmittanceInternal(fog, depthMeters);
  }
}
