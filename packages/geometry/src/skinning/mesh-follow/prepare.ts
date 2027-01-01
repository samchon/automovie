import { prepareMeshFollow } from "../../internal/mesh-follow/operations/prepareMeshFollow";

/**
 * Bind points to a neutral sheet for repeated poses, reusing supplied topology and bounds.
 *
 * The returned binder takes points, optional face anchors, held indices and
 * an optional finite nonnegative seed error in metres. Held points follow
 * their anchors directly. For adjustable points, omission requests the
 * lattice field and zero requests direct attachment. A positive limit keeps
 * the lattice seed only when the sum of absolute coordinate differences
 * from direct attachment fits the limit in the output precision.
 * The limit applies before settlement. Check contact on the final positions.
 */
export function prepare(...args: Parameters<typeof prepareMeshFollow>): ReturnType<typeof prepareMeshFollow> {
  return prepareMeshFollow(...args);
}
