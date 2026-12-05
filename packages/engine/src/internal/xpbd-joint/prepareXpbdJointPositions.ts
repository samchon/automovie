import type { IAutoMovieVector3, IAutoMovieQuaternion } from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEnginePhysicalRotationVector } from "../../physics/AutoMovieEnginePhysicalRotationVector";
import type { AutoMovieEngineXpbdArticulation } from "../../physics/AutoMovieEngineXpbdArticulation";
import { AutoMovieEngineXpbdJoint } from "../../physics/AutoMovieEngineXpbdJoint";
import { AutoMovieEngineXpbdMath } from "../../physics/AutoMovieEngineXpbdMath";
import { prepareProjectXpbdJointTree } from "./prepareProjectXpbdJointTree";
import { prepareXpbdJointAnchorArm } from "./prepareXpbdJointAnchorArm";

/*
 * The joint phase of one extended position-based dynamics step (Mueller,
 * Macklin, Chentanez, Jeschke and Kim 2020, section 3.3 and 3.4).
 *
 * `preparePositions` closes each joint's anchor gap with a hard point constraint
 * solved as one 3x3 block, then turns the child toward the nearest admitted
 * rotation of its anchor frame relative to the parent's, again as one block:
 * the box of the profile's free axes, locked axes held at zero
 * (`projectPhysicalJointRotation`), and the clinical swing-twist limit where
 * the joint declares one (`limitPhysicalSwingTwist`). Solving each attachment's
 * rows together removes the whole linearized error in one correction, whatever
 * the inertia's anisotropy, where a scalar constraint along the error direction
 * converges only over passes. `prepareMotors` drives each free axis's relative angular
 * velocity toward its motor's speed by the backward-Euler damper `mu = h c (s -
 * v')`, capped at the motor's torque times the substep, over each whole
 * articulation (`solveXpbdArticulation`) so a motor meets the inertia of
 * everything it moves; a joint outside the forest solves its motors with its
 * own attachment's velocity rows.
 */

/**
 * Prepare the position pass over the joints: each articulation's joints
 * projected together by the tree's direct Newton solve
 * (`solveXpbdJointTree`), then each joint outside the forest (closing a loop,
 * or with a kinematic child) by its own block correction.
 * Parameter kept: The world forest while its joint layout and body kinds hold.
 * Returns: One pass over the joints, in creation order, at their present
 * poses, given the substep's fourth power.
 */
export function prepareXpbdJointPositions(
  kept: AutoMovieEngineXpbdArticulation.IForest,
): (acceleration: number) => void {
  const trees = kept.roots
    .filter(
      (node: AutoMovieEngineXpbdArticulation.INode): boolean =>
        node.children.length !== 0,
    )
    .map(prepareProjectXpbdJointTree);
  const loops: (() => void)[] = kept.loops.map(preparePosition);
  return (acceleration): void => {
    for (const project of trees) project(acceleration);
    for (const position of loops) position();
  };
}

/**
 * Prepare the block correction of a joint outside the forest.
 */
function preparePosition(joint: AutoMovieEngineXpbdJoint): () => void {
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
    const gap: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      AutoMovieEngineVector3.add(parent.center, armP),
      AutoMovieEngineVector3.add(child.center, armC),
    );
    if (AutoMovieEngineVector3.length(gap) > 0)
      AutoMovieEngineXpbdMath.point(child, parent, gap, armC, armP);

    // The child's anchor frame turns into the admitted rotation.
    const base: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      parent.orientation,
      parentRotation,
    );
    const relative: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.inverse(base),
      AutoMovieEngineQuaternion.multiply(child.orientation, childRotation),
    );
    const boxed: IAutoMovieQuaternion = joint.project(relative);
    const admitted: IAutoMovieQuaternion =
      joint.limit === undefined ? boxed : joint.limit(boxed);
    const correction: IAutoMovieVector3 =
      AutoMovieEngineQuaternion.rotateVector(
        base,
        AutoMovieEnginePhysicalRotationVector.log(
          AutoMovieEngineQuaternion.multiply(
            admitted,
            AutoMovieEngineQuaternion.inverse(relative),
          ),
        ),
      );
    if (AutoMovieEngineVector3.length(correction) > 0)
      AutoMovieEngineXpbdMath.rotation(child, parent, correction);
  };
}
