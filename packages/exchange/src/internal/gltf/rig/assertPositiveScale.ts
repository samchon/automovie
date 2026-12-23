import type { IAutoMovieExternalMotionNodeInspection } from "@automovie/interface";

/**
 * Refuses a node whose scale mirrors or flattens what hangs below it.
 *
 * A rotation cannot carry a mirror, so the rests and keys below would turn the
 * wrong way.
 */
export function assertPositiveScale({
  id,
  transform: { scale },
}: IAutoMovieExternalMotionNodeInspection): void {
  if (scale.x <= 0 || scale.y <= 0 || scale.z <= 0)
    throw new Error(
      `Motion node "${id}" has the scale ${scale.x}, ${scale.y}, ${scale.z}, and only a positive one can lie at or above a bone.`,
    );
}
