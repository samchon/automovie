import type { IAutoMovieRigPose } from "@automovie/interface";

import type { IHumanCaptureAction } from "./IHumanCaptureAction";

/**
 * Give a person a face in a pose.
 *
 * @param weights Weight of each channel of the face by its name, 0 to 1.
 * @param pose What the body does meanwhile. Absent, it rests.
 */
export function faceHumanCaptureAction(
  name: string,
  weights: Readonly<Record<string, number>>,
  { root, values }: IAutoMovieRigPose = { root: null, values: [] },
): IHumanCaptureAction {
  return {
    name,
    pose: {
      root,
      values: [...values, ...Object.entries(weights).map(([of, value]) => ({ coordinate: { of }, value }))],
    },
  };
}
