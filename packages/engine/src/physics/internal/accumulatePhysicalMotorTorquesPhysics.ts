import type {
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalProfile,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { AutoMovieEngineXpbdBody } from "../AutoMovieEngineXpbdBody";
import { physicalSegmentIndex } from "./physicalSegmentIndex";

/*
 * Map a Cartesian actuator demand through virtual work, tau=J^T wrench (Pratt
 * et al., ICRA 1997). A point-force column is axis cross lever; reverse
 * traversal controls a proximal body relative to the support. Accumulate in
 * each actual parent joint frame. The existing implicit joint motors apply
 * these demands within their torque caps, rather than forcing tiny coordinate
 * carriers directly or adding external momentum to an unsupported assembly.
 */
export function accumulatePhysicalMotorTorquesPhysics(
  input: IAccumulatePhysicalMotorTorquesInput,
): void {
  const ancestors: string[] = [];
  let carrier: string | undefined = input.carrier;
  while (carrier) {
    ancestors.push(carrier);
    carrier = input.profile.joints.find(
      (joint: IAutoMoviePhysicalJoint): boolean => joint.child === carrier,
    )?.parent;
  }
  for (const bone of input.chain) {
    if (!ancestors.includes(bone)) continue;
    const index: number = input.profile.joints.findIndex(
      (candidate: IAutoMoviePhysicalJoint): boolean => candidate.child === bone,
    );
    if (index < 0) continue;
    const joint: IAutoMoviePhysicalJoint = input.profile.joints[index]!;
    const parent: AutoMovieEngineXpbdBody =
      input.segments[physicalSegmentIndex(input.profile, joint.parent)]!;
    const frame: IAutoMovieRigidTransform["rotation"] =
      AutoMovieEngineQuaternion.multiply(
        parent.rotation(),
        joint.parentFrame.rotation,
      );
    const pivot: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      parent.translation(),
      AutoMovieEngineQuaternion.rotateVector(
        parent.rotation(),
        joint.parentFrame.position,
      ),
    );
    const moment: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.cross(
        AutoMovieEngineVector3.subtract(input.point, pivot),
        input.force,
      ),
      input.torque,
    );
    const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(frame),
      AutoMovieEngineVector3.scale(moment, input.reverse ? -1 : 1),
    );
    input.torques[index] = AutoMovieEngineVector3.add(
      input.torques[index] ?? { x: 0, y: 0, z: 0 },
      local,
    );
  }
}

interface IAccumulatePhysicalMotorTorquesInput {
  /*
   * Admitted articulated geometry.
   */ profile: IAutoMoviePhysicalProfile;
  /*
   * Current actual native segments.
   */ segments: readonly AutoMovieEngineXpbdBody[];
  /*
   * Actuator path from proximal to distal.
   */ chain: readonly string[];
  /*
   * Actual segment carrying the application point, independent of the support
   * endpoint owner.
   */ carrier: string;
  /*
   * World point controlled by the force.
   */ point: IAutoMovieVector3;
  /*
   * Bounded Cartesian demand, newtons.
   */ force: IAutoMovieVector3;
  /*
   * Bounded world moment at that point, N m.
   */ torque: IAutoMovieVector3;
  /*
   * Control the proximal root relative to a distal support when true.
   */ reverse: boolean;
  /*
   * Existing joint-frame feed-forward demands to accumulate, in the profile's
   * joint order.
   */ torques: (IAutoMovieVector3 | undefined)[];
}
