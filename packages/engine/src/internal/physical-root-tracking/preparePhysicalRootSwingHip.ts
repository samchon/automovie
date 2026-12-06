import type {
  IAutoMovieFootfallPattern,
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieEngineXpbdJoint } from "../../physics/AutoMovieEngineXpbdJoint";
import { multiply } from "../rotation/quaternion";
import { rotateVector } from "../rotation/quaternion";

/** Prepare the torque a swinging hip exerts on its thigh, in world N m (Yin, Loken and van de Panne 2007, Section 3.2). */
export function preparePhysicalRootSwingHip(
  body: IAutoMoviePhysicalSimulationInput.IBody,
  joints: readonly AutoMovieEngineXpbdJoint[],
  limb: IAutoMovieFootfallPattern.ILimb,
): (
  torques: readonly (IAutoMovieVector3 | undefined)[],
) => IAutoMovieVector3 {
  const index: number = body.profile.joints.findIndex(
    (candidate: IAutoMoviePhysicalJoint): boolean =>
      candidate.child === limb.chain[0],
  );
  const native: AutoMovieEngineXpbdJoint | undefined = joints[index];
  return (
    torques: readonly (IAutoMovieVector3 | undefined)[],
  ): IAutoMovieVector3 => {
    const local: IAutoMovieVector3 | undefined = torques[index];
    if (!native || !local) return { x: 0, y: 0, z: 0 };
    const frame: IAutoMovieQuaternion = multiply(
      native.parent.rotation(),
      native.joint.parentFrame.rotation,
    );
    return rotateVector(frame, local);
  };
}
