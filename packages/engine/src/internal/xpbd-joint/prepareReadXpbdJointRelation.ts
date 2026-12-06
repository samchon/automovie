import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { AutoMovieEngineXpbdJoint } from "../../physics/AutoMovieEngineXpbdJoint";
import { inverse as inverseQuaternion } from "../rotation/quaternion/inverse";
import { multiply as multiplyQuaternion } from "../rotation/quaternion/multiply";
import { normalize as normalizeQuaternion } from "../rotation/quaternion/normalize";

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
    const frame: IAutoMovieQuaternion = multiplyQuaternion(
      parent.orientation,
      parentRotation,
    );
    return normalizeQuaternion(
      multiplyQuaternion(
        inverseQuaternion(frame),
        multiplyQuaternion(child.orientation, childRotation),
      ),
    );
  };
}
