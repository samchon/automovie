import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanHand,
  IAutoMovieResult as Result,
} from "@automovie/interface";

import { handSite } from "../human-goals/handSite";
import { motionFailure } from "../motion/motionFailure";
import type { IRig } from "../performance/retainedRigs";
import type { IDigitContact } from "./IDigitContact";
import { prepareDigitSolver } from "./prepareDigitSolver";

export function prepareDigitContact(
  rig: IRig,
  side: AutoMovieHumanSide,
  digit: IAutoMovieMotionHumanHand.DigitSurface,
  tolerance: number,
): Result<Fit, Finding, null> {
  const solver = prepareDigitSolver(rig, side, digit, tolerance);
  if (!solver.success) return solver;
  const site = handSite(side, digit);
  const solve: Fit = (root, joints, target) => {
    const result = solver.value(
      {
        skeleton: rig.skeleton!.id,
        root: {
          translation: root.position,
          rotation: root.rotation,
          scale: { x: 1, y: 1, z: 1 },
        },
        joints: [...joints],
      },
      target.position,
      Q.rotateVector(target.rotation, { x: 0, y: -1, z: 0 }),
      false,
      Q.rotateVector(target.rotation, { x: 0, y: 0, z: 1 }),
    );
    if (!(result.residual <= tolerance))
      return motionFailure("motion.hand", "reach", site, `a point within ${tolerance} m`,
        `The fitted material point misses its target by ${result.residual} m.`, ["target"]);
    return { success: true, value: { ...result, forward: result.forward! } };
  };
  return { success: true, value: solve };
}

type Fit = (
  root: Frame,
  joints: readonly IAutoMovieJointPose[],
  target: Frame,
) => Result<IDigitContact, Finding, null>;
