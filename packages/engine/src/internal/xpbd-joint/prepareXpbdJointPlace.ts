import type {
  IAutoMovieRigidTransform,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEnginePhysicalRotationVector } from "../../physics/AutoMovieEnginePhysicalRotationVector";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import type { AutoMovieEngineXpbdJoint } from "../../physics/AutoMovieEngineXpbdJoint";
import { readXpbdJointAnchor } from "./readXpbdJointAnchor";
import { readXpbdJointAnchorArm } from "./readXpbdJointAnchorArm";
import type { XpbdJointPlace } from "./XpbdJointPlace";
import { addScaled as addScaledVector3 } from "../vectors/vector3/addScaled";
import { add as addVector3 } from "../vectors/vector3/add";
import { inverse as inverseQuaternion } from "../rotation/quaternion/inverse";
import { multiply as multiplyQuaternion } from "../rotation/quaternion/multiply";
import { normalize as normalizeQuaternion } from "../rotation/quaternion/normalize";
import { subtract as subtractVector3 } from "../vectors/vector3/subtract";

/**
 * Place a joint's child from its parent's present pose by the joint's model at
 * its new position variables (Featherstone 2008, chapter 4, the joint transform
 * `X_J(q)`): a chart's free angles moved by their changes and the rest of the
 * relative rotation kept, `compose(q + dq) compose(q)^-1 r`, or, for a joint
 * without a chart, the relative rotation turned by the changes about its
 * frame's axes; the anchor gap is kept as it was.
 */
export function prepareXpbdJointPlace(
  joint: AutoMovieEngineXpbdJoint,
): XpbdJointPlace {
  const child: AutoMovieEngineXpbdBody = joint.child;
  const { chart } = joint;
  const pf: IAutoMovieRigidTransform = joint.parentFrame();
  const cf: IAutoMovieRigidTransform = joint.childFrame();
  const fromChildFrame: IAutoMovieQuaternion =
    inverseQuaternion(cf.rotation);
  return (before, changes) => {
    if (!child.dynamic) return;
    let relative: IAutoMovieQuaternion;
    if (chart !== undefined) {
      const angles: number[] = chart.nearest(before.relative);
      const moved: number[] = [...angles];
      joint.axes.forEach((axis, k: number): void => {
        moved[axis.turn!]! += changes[k]!;
      });
      relative = multiplyQuaternion(
        multiplyQuaternion(
          chart.compose(moved),
          inverseQuaternion(
            chart.compose(angles),
          ),
        ),
        before.relative,
      );
    } else {
      const directions: IAutoMovieVector3[] = joint.directions(
        before.relative,
      );
      let turn: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      changes.forEach((change: number, k: number): void => {
        turn = addScaledVector3(turn, directions[k]!, change);
      });
      relative = multiplyQuaternion(
        AutoMovieEnginePhysicalRotationVector.exp(turn),
        before.relative,
      );
    }

    // The child's pose from its parent's through the joint's two frames.
    child.orientation = normalizeQuaternion(
      multiplyQuaternion(
        multiplyQuaternion(
          multiplyQuaternion(
            joint.parent.orientation,
            pf.rotation,
          ),
          relative,
        ),
        fromChildFrame,
      ),
    );
    child.center = subtractVector3(
      addVector3(readXpbdJointAnchor(joint.parent, pf.position), before.gap),
      readXpbdJointAnchorArm(child, cf.position),
    );
  };
}
