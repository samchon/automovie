import type { IAutoMovieVector3, IAutoMovieQuaternion } from "@automovie/interface";
import type { AutoMovieEngineXpbdJoint } from "../../physics/AutoMovieEngineXpbdJoint";
import { prepareXpbdJointAnchorArm } from "./prepareXpbdJointAnchorArm";
import { add as addVector3 } from "../vectors/vector3/add";
import { inverse as inverseQuaternion } from "../rotation/quaternion/inverse";
import { length as lengthVector3 } from "../vectors/vector3/length";
import { multiply as multiplyQuaternion } from "../rotation/quaternion/multiply";
import { rotateVector as rotateVectorQuaternion } from "../rotation/quaternion/rotateVector";
import { subtract as subtractVector3 } from "../vectors/vector3/subtract";
import { applyXpbdPointCorrection } from "../xpbd-dynamics/applyXpbdPointCorrection";
import { applyXpbdRotationCorrection } from "../xpbd-dynamics/applyXpbdRotationCorrection";
import { rotationVectorLog } from "../physical-rotation-vector/rotationVectorLog";

/**
 * Prepare the block correction of a joint outside the forest.
 */
export function prepareXpbdJointPositionsPosition(joint: AutoMovieEngineXpbdJoint): () => void {
  const { parent, child } = joint;
  const armOfParent: () => IAutoMovieVector3 = prepareXpbdJointAnchorArm(
    parent,
    joint.parentFrame().position,
  );
  const armOfChild: () => IAutoMovieVector3 = prepareXpbdJointAnchorArm(
    child,
    joint.childFrame().position,
  );
  const parentRotation: IAutoMovieQuaternion = joint.parentFrame().rotation;
  const childRotation: IAutoMovieQuaternion = joint.childFrame().rotation;
  return (): void => {
    if (!parent.dynamic && !child.dynamic) return;

    // The anchors coincide.
    const armP: IAutoMovieVector3 = armOfParent();
    const armC: IAutoMovieVector3 = armOfChild();
    const gap: IAutoMovieVector3 = subtractVector3(
      addVector3(parent.center, armP),
      addVector3(child.center, armC),
    );
    if (lengthVector3(gap) > 0)
      applyXpbdPointCorrection(child, parent, gap, armC, armP);

    // The child's anchor frame turns into the admitted rotation.
    const base: IAutoMovieQuaternion = multiplyQuaternion(
      parent.orientation,
      parentRotation,
    );
    const relative: IAutoMovieQuaternion = multiplyQuaternion(
      inverseQuaternion(base),
      multiplyQuaternion(child.orientation, childRotation),
    );
    const boxed: IAutoMovieQuaternion = joint.project(relative);
    const admitted: IAutoMovieQuaternion =
      joint.limit === undefined ? boxed : joint.limit(boxed);
    const correction: IAutoMovieVector3 =
      rotateVectorQuaternion(
        base,
        rotationVectorLog(
          multiplyQuaternion(
            admitted,
            inverseQuaternion(relative),
          ),
        ),
      );
    if (lengthVector3(correction) > 0)
      applyXpbdRotationCorrection(child, parent, correction);
  };
}
