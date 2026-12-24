import type { IAutoMovieExpression } from "@automovie/interface";

import { GAZE_CHANNELS } from "./GAZE_CHANNELS";

/**
 * Remove from a face's weights the gaze that the eye bones have taken over.
 *
 * @param weights The weights of the expression before the eyes were turned.
 * @param before That expression.
 * @param after The expression that `prepareResolveLookAt` left to the face.
 */
export function dropGazeWeights(
  weights: Map<string, number>,
  before: IAutoMovieExpression | null,
  after: IAutoMovieExpression | null,
): void {
  if (!before || before === after) return;
  for (const channel of GAZE_CHANNELS) weights.delete(channel);
  for (const shown of [before, before.leaving])
    if (
      shown &&
      shown.preset !== after?.preset &&
      shown.preset !== after?.leaving?.preset
    )
      weights.delete(shown.preset);
}
