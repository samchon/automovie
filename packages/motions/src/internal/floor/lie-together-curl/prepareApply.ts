import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { ICurl as ILieTogetherCurlCurl } from "./ICurl";

/**
 * Prepare a posture curled by a ratio of a curl.
 * Parameter curl: The curl.
 * Returns: A reader of the curled posture from the posture and the ratio, 0
 * to 1.
 */
export function prepareApply(
  curl: ILieTogetherCurlCurl,
): (
  posture: IAutoMovieMotionHumanPosture,
  ratio: number,
) => IAutoMovieMotionHumanPosture {
  if (curl.flexion === 0)
    return (
      posture: IAutoMovieMotionHumanPosture,
    ): IAutoMovieMotionHumanPosture => posture;
  return (
    posture: IAutoMovieMotionHumanPosture,
    ratio: number,
  ): IAutoMovieMotionHumanPosture => {
    const was: readonly [number, number, number] = posture.joints.spine ?? [
      0, 0, 0,
    ];
    return {
      ...posture,
      joints: {
        ...posture.joints,
        spine: [was[0] + curl.flexion * ratio, was[1], was[2]],
      },
    };
  };
}
