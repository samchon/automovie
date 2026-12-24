import { AutoMovieGeometryExpressionChannelsOperations as Channels } from "@automovie/geometry";
import type { IAutoMovieExpressionRecipe } from "@automovie/interface";

import { CLOSED_LIDS } from "../../../internal/oculomotor/CLOSED_LIDS";
import type { IMotionFeatureCase } from "../feature/IMotionFeatureCase";
import type { IMotionFeaturePromise } from "../feature/IMotionFeaturePromise";

/**
 * Every channel a face names has the weight the face declares for it, to a hundredth.
 *
 * A lid may be closed farther than the face asks, because the eyes blink over the whole face.
 *
 * @param face The face as the play declares it.
 * @param during While it is fully there.
 * @param share The share of it the play shows.
 */
export function facePromises(
  face: IAutoMovieExpressionRecipe,
  during: IMotionFeatureCase.Span,
  share: number = 1,
): readonly IMotionFeaturePromise[] {
  return [...Channels.flattenExpressionRecipe(face).weights].map(([channel, weight]) => ({
    type: "show", channel, during, minimum: share * weight - WEIGHT,
    ...(channel in CLOSED_LIDS ? {} : { maximum: share * weight + WEIGHT }),
  }));
}

/** How exactly a declared weight has to show, an authored choice: no weight here is declared finer. */
const WEIGHT = 0.01;
