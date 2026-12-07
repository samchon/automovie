import type { IGazeLayerRequest } from "./IGazeLayerRequest";
import type { IHumanGazeContext } from "./IHumanGazeContext";
import { prepareHumanGazeAim } from "./prepareHumanGazeAim";

/**
 * A request with what the person it is applied to fixes: its target's reader
 * and the aim of its recruited parts on that body.
 */
export interface IGazeLayerBound extends IGazeLayerRequest {
  /**
   * Where its target is at a second.
   */
  aimAt: ReturnType<IHumanGazeContext["prepareAim"]>;

  /**
   * The posture with the gaze of its parts on a point.
   */
  aim: ReturnType<typeof prepareHumanGazeAim>;
}
