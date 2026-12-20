import {
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryQuaternion as Q,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanHand,
  IAutoMovieResult as Result,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import { handSite } from "../human-goals/handSite";
import { motionFailure } from "../motion/motionFailure";
import type { IRig } from "../performance/retainedRigs";
import type { IDigitContact } from "./IDigitContact";
import { prepareDigitRig } from "./prepareDigitRig";
import { prepareFitDigitToTarget } from "./prepareFitDigitToTarget";

type Fit = (
  root: Frame,
  joints: readonly IAutoMovieJointPose[],
  target: Frame,
) => Result<IDigitContact, Finding, null>;

export function prepareDigitContact(
  rig: IRig,
  side: AutoMovieHumanSide,
  digit: IAutoMovieMotionHumanHand.DigitSurface,
  tolerance: number,
): Result<Fit, Finding, null> {
  const site = handSite(side, digit);
  const material = rig.sites.get(site);
  const skeleton = rig.skeleton;
  // Both Tip and Pad are measured in the distal phalanx's rest frame.
  const name = digit[0]!.toUpperCase() + digit.slice(1, -3);
  if (!skeleton || !material || material.bone !== side + name + "Distal")
    return motionFailure("motion.hand", "reference", site, "a measured distal material frame",
      "The requested digit has no matching tip or pad.", ["digit"]);
  const { bone, frame } = material;
  const middle = rig.parents.get(bone);
  const first = middle && rig.parents.get(middle);
  const thumb = name === "Thumb";
  if (!first || !middle || rig.parents.get(first) !== `${side}Hand` ||
      first !== side + name + (thumb ? "Metacarpal" : "Proximal") ||
      middle !== side + name + (thumb ? "Proximal" : "Intermediate"))
    return motionFailure("motion.hand", "reference", site, "a complete wrist-to-digit chain",
      "The material frame is not attached through the requested digit.", ["digit"]);
  const bones = [first, middle, bone];
  const fit = prepareFitDigitToTarget({
    skeleton,
    bones,
    rig: prepareDigitRig(skeleton, bones, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame),
    restFrames: AutoMovieHumanoidRestFrame,
    effector: {
      bone,
      point: frame.position,
      normal: Q.rotateVector(frame.rotation, { x: 0, y: 1, z: 0 }),
    },
    forward: Q.rotateVector(frame.rotation, { x: 0, y: 0, z: 1 }),
    contactTolerance: tolerance,
  });

  // Bind at a key after the arm fit. The hand track owns angular admission
  // and rechecks the actual material frame throughout a requested hold.
  const solve: Fit = (root, joints, target) => {
    const result = fit({
      skeleton: skeleton.id,
      root: { translation: root.position, rotation: root.rotation, scale: { x: 1, y: 1, z: 1 } },
      joints: [...joints],
    }, target.position, Q.rotateVector(target.rotation, { x: 0, y: -1, z: 0 }),
    false, Q.rotateVector(target.rotation, { x: 0, y: 0, z: 1 }));
    if (!(result.residual <= tolerance))
      return motionFailure("motion.hand", "reach", site, `a point within ${tolerance} m`,
        `The fitted material point misses its target by ${result.residual} m.`, ["target"]);
    return { success: true, value: { ...result, forward: result.forward! } };
  };
  return { success: true, value: solve };
}
