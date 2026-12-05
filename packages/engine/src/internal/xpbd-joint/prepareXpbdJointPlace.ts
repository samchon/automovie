import type {
  IAutoMovieRigidTransform,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEnginePhysicalRotationVector } from "../../physics/AutoMovieEnginePhysicalRotationVector";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import type { AutoMovieEngineXpbdJoint } from "../../physics/AutoMovieEngineXpbdJoint";
import { readXpbdJointAnchor } from "./readXpbdJointAnchor";
import { readXpbdJointAnchorArm } from "./readXpbdJointAnchorArm";
import type { XpbdJointPlace } from "./XpbdJointPlace";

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
    AutoMovieEngineQuaternion.inverse(cf.rotation);
  return (before, changes) => {
    if (!child.dynamic) return;
    let relative: IAutoMovieQuaternion;
    if (chart !== undefined) {
      const angles: number[] = chart.nearest(before.relative);
      const moved: number[] = [...angles];
      joint.axes.forEach((axis, k: number): void => {
        moved[axis.turn!]! += changes[k]!;
      });
      relative = AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.multiply(
          chart.compose(moved),
          AutoMovieEngineQuaternion.inverse(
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
        turn = AutoMovieEngineVector3.addScaled(turn, directions[k]!, change);
      });
      relative = AutoMovieEngineQuaternion.multiply(
        AutoMovieEnginePhysicalRotationVector.exp(turn),
        before.relative,
      );
    }

    // The child's pose from its parent's through the joint's two frames.
    child.orientation = AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.multiply(
            joint.parent.orientation,
            pf.rotation,
          ),
          relative,
        ),
        fromChildFrame,
      ),
    );
    child.center = AutoMovieEngineVector3.subtract(
      AutoMovieEngineVector3.add(readXpbdJointAnchor(joint.parent, pf.position), before.gap),
      readXpbdJointAnchorArm(child, cf.position),
    );
  };
}
