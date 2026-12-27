import { SEMANTIC_MASK_SPACE_NODE } from "../internal/semantic-mask/SEMANTIC_MASK_SPACE_NODE";

/**
 * Name of the viewer group holding a scene's standable ground.
 *
 * Mirrors `SPACE_GROUP_NAME` in `@automovie/render`. `@automovie/film` cannot
 * import `@automovie/render`, and the mask has to be derivable without a
 * renderer, so both packages share this wire identifier `"__automovie_space"`.
 */
export const AutoMovieFilmSemanticMaskSpaceNode: typeof SEMANTIC_MASK_SPACE_NODE =
  SEMANTIC_MASK_SPACE_NODE;
