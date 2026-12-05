import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type {
  IHumanHandTargetPosture as IPosture,
} from "./IHumanHandTargetPosture";
import { prepareHumanFramePoint } from "../reference-frames/prepareHumanFramePoint";
import { prepareHumanHandAlignment } from "./prepareHumanHandAlignment";

/**
 * Prepare the original heading/up choice of a hand's rotation.
 */
function prepareOriented(
  align: ReturnType<typeof prepareHumanHandAlignment>,
): (
  posture: IPosture,
  normal: IAutoMovieVector3,
  explicit: IAutoMovieVector3 | undefined,
) => IAutoMovieQuaternion {
  return (
    posture: IPosture,
    normal: IAutoMovieVector3,
    explicit: IAutoMovieVector3 | undefined,
  ): IAutoMovieQuaternion => {
    let forward: IAutoMovieVector3;
    if (explicit !== undefined) forward = explicit;
    else {
      const heading: IAutoMovieVector3 = prepareHumanFramePoint({
        origin: { x: 0, y: 0, z: 0 },
        yaw: posture.yaw,
      })({ x: 0, y: 0, z: 1 });
      forward =
        Math.abs(AutoMovieEngineVector3.dot(heading, normal)) < ALONG
          ? heading
          : { x: 0, y: 1, z: 0 };
    }
    return align({ normal, forward });
  };
}

export { prepareOriented as prepareOrientedHumanHandTarget };

/**
 * The original cosine beyond which the current heading counts as along the
 * normal.
 */
const ALONG: number = 0.9;
