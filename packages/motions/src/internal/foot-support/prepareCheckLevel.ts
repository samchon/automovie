import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { Endpoint } from "./Endpoint";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

/**
 * Require the rectangle level: its farthest corner within a rigid contact's
 * press of its centre's height, `hypot(x, z) sin(tilt)`.
 */
export function prepareCheckLevel(
  endpoint: Endpoint,
): (rotation: IAutoMovieQuaternion, t: number) => void {
  const radius: number = Math.hypot(endpoint.x, endpoint.z);
  return (rotation: IAutoMovieQuaternion, t: number): void => {
    const up: number = AutoMovieEngineQuaternion.rotateVector(rotation, {
      x: 0,
      y: 1,
      z: 0,
    }).y;
    const tilt: number = Math.sqrt(Math.max(0, 1 - up * up));
    if (up <= 0 || radius * tilt > AutoMovieEngineFilmTolerance.RIGID)
      throw createHumanMotionAbort({
        kind: "base",
        axis: endpoint.axis,
        value: t,
        feasible: null,
        reason: "A support rectangle is tilted",
        fix: "Keep both support rectangles level through the crossing",
      });
  };
}
