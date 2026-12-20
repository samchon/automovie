import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { placeTransformedPoint } from "../film-shared/placeTransformedPoint";

/** Place an actor's pose root, or its node origin when unrooted, in the shot. */
export function actorPosition(
  root: IAutoMovieTransform | null,
  nodeTransform: IAutoMovieTransform,
): IAutoMovieVector3 {
  return root === null
    ? nodeTransform.translation
    : placeTransformedPoint(nodeTransform, root.translation);
}
