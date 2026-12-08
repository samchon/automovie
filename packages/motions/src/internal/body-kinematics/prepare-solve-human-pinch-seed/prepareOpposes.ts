import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { HUMAN_PINCH_CONTACT } from "../../hand-kinematics/HUMAN_PINCH_CONTACT";
import type { IPads } from "./IPads";

/** Whether the pads oppose along the line between them within the tilt at
 * which a face still touches the pad itself (the radius times the tilt's sine
 * within the contact tolerance). */
export function prepareOpposes(
  radius: number,
): (at: IPads, between: IAutoMovieVector3) => boolean {
  const limit: number = Math.cos(Math.asin(HUMAN_PINCH_CONTACT / radius));
  return (at: IPads, between: IAutoMovieVector3): boolean => {
    const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(between);
    return (
      -AutoMovieEngineVector3.dot(at.thumb.normal, at.index.normal) >= limit &&
      AutoMovieEngineVector3.dot(at.index.normal, axis) >= limit &&
      -AutoMovieEngineVector3.dot(at.thumb.normal, axis) >= limit
    );
  };
}
