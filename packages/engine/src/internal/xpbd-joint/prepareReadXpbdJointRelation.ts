import type { IAutoMovieQuaternion } from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import type { AutoMovieEngineXpbdJoint } from "../../physics/AutoMovieEngineXpbdJoint";

/**
 * A joint's relation at the present poses: the child's anchor frame relative to
 * the parent's, normalised, the rotation its admission and its coordinates
 * read.
 * Parameter joint: The joint.
 * Returns: The child's anchor frame in the parent's, unit.
 */
export function prepareReadXpbdJointRelation(
  joint: Pick<
    AutoMovieEngineXpbdJoint,
    "parent" | "child" | "parentFrame" | "childFrame"
  >,
): () => IAutoMovieQuaternion {
  const { parent, child } = joint;
  const parentRotation: IAutoMovieQuaternion = joint.parentFrame().rotation;
  const childRotation: IAutoMovieQuaternion = joint.childFrame().rotation;
  return () => {
    const frame: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      parent.orientation,
      parentRotation,
    );
    return AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.inverse(frame),
        AutoMovieEngineQuaternion.multiply(child.orientation, childRotation),
      ),
    );
  };
}
