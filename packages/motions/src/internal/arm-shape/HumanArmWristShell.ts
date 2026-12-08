import {
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieAngleRange,
  IAutoMovieJointAxes,
  IAutoMovieMotionHumanArmGeometry,
} from "@automovie/interface";

import { humanArmWristShellRadius } from "../../internal/arm-shape/humanArmWristShellRadius";
import { prepareClampHumanArmJoint } from "../arm-trajectory/kinematics/prepareClampHumanArmJoint";

/**
 * The native wrist's inner reach radius. A flexion hinge with locked abduction
 * and a distal forearm twist has a proven radius. Other rigs use zero, the
 * lower bound valid without those assumptions.
 * Parameter setup: The native arm setup.
 * Returns: The conservative minimum wrist radius, metres.
 */
export function HumanArmWristShell(
  setup: IAutoMovieMotionHumanArmGeometry.ISetup,
): number {
  const flexion: IAutoMovieAngleRange | null | undefined =
    setup.constraint.lower?.flexion;
  if (flexion === null || flexion === undefined || setup.free[4]) return 0;
  const bone: IAutoMovieMotionHumanArmGeometry.ISetup["bones"]["lower"] =
    setup.bones.lower;
  const frame = AutoMovieEngineHumanoidRestFrame[bone];
  const fixed: number = prepareClampHumanArmJoint(setup, bone)([0, 0, 0])[1];
  if (
    AutoMovieEngineKinematics.prepareToRigAngle(frame?.abduction)(fixed) !== 0
  )
    return 0;
  const basis: IAutoMovieJointAxes = setup.basis(bone, "wrist reach shell");
  if (
    basis.rotationOrder !== "flexion-abduction-twist" &&
    basis.twistPlacement !== "distal"
  )
    return 0;
  const rigged: ReturnType<typeof AutoMovieEngineKinematics.prepareToRigAngle> =
    AutoMovieEngineKinematics.prepareToRigAngle(frame?.flexion);
  const from: number = rigged(flexion.min)!;
  const to: number = rigged(flexion.max)!;
  return humanArmWristShellRadius(
    AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(setup.rest.lower.rotation),
      setup.rest.lower.translation,
    ),
    setup.rest.hand.translation,
    basis,
    { min: Math.min(from, to), max: Math.max(from, to) },
  );
}
